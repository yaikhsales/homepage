"use client";

/* Photos of a finished session on a strip that moves by itself. Every photo is as tall as the frame, so upright
 * ones stand side by side and fill it; none is cropped. A finger can swipe it. */
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLang } from "@/app/i18n";

export default function PhotoSlideshow({ photos, label }: { photos: string[]; label: string }) {
  const { t } = useLang();
  const strip = useRef<HTMLDivElement>(null);
  const [hold, setHold] = useState(false);
  const [moves, setMoves] = useState(false); // more photos than fit

  const measure = useCallback(() => {
    const el = strip.current;
    if (el) setMoves(el.scrollWidth > el.clientWidth + 4);
  }, []);
  useEffect(() => {
    measure(); // photos already loaded from the cache fire no load event
    const seen = new ResizeObserver(measure);
    if (strip.current) seen.observe(strip.current);
    return () => seen.disconnect();
  }, [measure]);

  // To the next photo's left edge; from the end back to the start, and the other way round.
  const go = useCallback((step: 1 | -1) => {
    const el = strip.current;
    if (!el) return;
    const end = el.scrollWidth - el.clientWidth;
    const edges = [...Array.from(el.querySelectorAll("img"), (i) => Math.min(i.offsetLeft, end)), end];
    const at = el.scrollLeft;
    const to = step > 0 ? edges.find((x) => x > at + 4) ?? 0 : edges.reverse().find((x) => x < at - 4) ?? end;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: to, behavior: calm ? "auto" : "smooth" });
  }, []);

  useEffect(() => {
    if (!moves || hold || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => go(1), 4500);
    return () => clearInterval(id);
  }, [moves, hold, go]);

  const arrow = "absolute top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-yai-navy/70 text-white transition hover:bg-yai-orange focus-visible:outline focus-visible:outline-2 focus-visible:outline-white";
  return (
    <div role="group" aria-roledescription="slideshow" aria-label={label} className="relative aspect-[4/3] overflow-hidden bg-yai-navy"
      onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}
      onTouchStart={() => setHold(true)} onTouchEnd={() => setHold(false)} onTouchCancel={() => setHold(false)}>
      {/* Seen only when there are too few photos to fill the frame. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photos[0]} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-xl" />
      <div ref={strip} className="absolute inset-0 snap-x snap-mandatory overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className={`flex h-full w-max min-w-full gap-1 ${moves ? "" : "justify-center"}`}>
          {photos.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt={`${label} ${i + 1}/${photos.length}`} onLoad={measure} draggable={false}
              className="h-full w-auto shrink-0 snap-start object-contain" />
          ))}
        </div>
      </div>
      {moves && (
        <>
          <button type="button" onClick={() => go(-1)} aria-label={t("ev.prev")} className={`${arrow} left-3`}><ChevronLeft size={24} aria-hidden /></button>
          <button type="button" onClick={() => go(1)} aria-label={t("ev.next")} className={`${arrow} right-3`}><ChevronRight size={24} aria-hidden /></button>
        </>
      )}
    </div>
  );
}
