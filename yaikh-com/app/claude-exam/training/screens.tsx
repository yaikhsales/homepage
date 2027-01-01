"use client";

/* The app that the student makes, on a computer and on a phone below it (Gamini, 2027-01-01). Both are the same app with the same data, each with the
 * layout for its screen. They stand there from the beginning, so that the student sees where the app will appear. */
import { useEffect, useRef, useState } from "react";
import { Monitor, Smartphone } from "lucide-react";
import type { Words } from "./shared";

/** The computer layout is made for this many pixels; in a smaller tower the whole screen becomes a little smaller. */
const MADE_FOR = 420;

export function Screens({ t, computer, phone, empty }: { t: Words; computer?: React.ReactNode; phone?: React.ReactNode; /** What stands on the screens while there is no app. */ empty?: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null), [zoom, setZoom] = useState(1);
  useEffect(() => {
    const e = box.current;
    if (!e) return;
    const fit = () => { if (e.clientWidth) setZoom(Math.min(1, e.clientWidth / MADE_FOR)); }, o = new ResizeObserver(fit);
    fit(); o.observe(e);
    return () => o.disconnect();
  }, []);
  const label = "mb-1.5 flex items-center justify-center gap-1.5 text-[15px] font-semibold leading-snug text-s-quiet";
  return (
    <div className="space-y-5">
      <figure data-device="computer" className="mx-auto max-w-[600px]">
        <figcaption className={label}><Monitor size={17} aria-hidden="true" />{t.w("onComputer")}</figcaption>
        <div className={`overflow-hidden rounded-xl border-[7px] bg-s-card ${empty ? "border-s-field" : "border-s-ink"}`}>
          <p aria-hidden="true" className="flex gap-1.5 border-b border-s-line bg-s-soft px-2.5 py-1.5">{[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 rounded-full bg-s-field" />)}</p>
          <div ref={box} className={empty ? "grid aspect-[16/8.4] place-items-center px-5 text-center text-s-quiet" : ""}>{empty || <div style={{ zoom }} className="min-h-[250px]">{computer}</div>}</div>
        </div>
        <div aria-hidden="true" className={`mx-auto h-3 w-16 ${empty ? "bg-s-field" : "bg-s-ink"}`} /><div aria-hidden="true" className={`mx-auto h-1.5 w-32 rounded-full ${empty ? "bg-s-field" : "bg-s-ink"}`} />
      </figure>
      <figure data-device="phone">
        <figcaption className={label}><Smartphone size={17} aria-hidden="true" />{t.w("onPhone")}</figcaption>
        <div className={`mx-auto overflow-hidden rounded-[30px] border-[7px] bg-s-card ${empty ? "grid h-[230px] max-w-[140px] place-items-center border-s-field p-3 text-center text-[15px] leading-snug text-s-quiet" : "max-w-[330px] border-s-ink"}`}>{empty ? <span aria-hidden="true">{empty}</span> : phone}</div>
      </figure>
    </div>
  );
}
