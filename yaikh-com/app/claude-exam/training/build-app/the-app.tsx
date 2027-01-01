"use client";

/* The app that AI builds in practice 4. Every flaw can be seen or tried here, and no word on the page says what is wrong. Nothing is real: no
 * booking, key or message leaves the browser, and the photos are drawings. */
import { useState } from "react";
import { Bath, CalendarCheck, Camera, Car as CarIcon, KeyRound, type LucideIcon, Moon } from "lucide-react";
import type { Pair } from "@/lib/exam-training";
import { Car, Dot } from "../car-wash/car-wash-app";
import { CAR_WASH } from "../car-wash/content";
import { Screens } from "../screens";
import { FOCUS, type Words } from "../shared";
import { APP, DAY, NIGHT, SAY } from "./words";

export type PageId = "booking" | "keys" | "photos";
type X = { of: (p: Readonly<Pair>) => string; num: (n: string | number) => string };
const ICON: Record<PageId, LucideIcon> = { booking: CalendarCheck, keys: KeyRound, photos: Camera };
const BIG = `min-h-[52px] w-full rounded-xl px-3 py-2 font-bold leading-snug text-s-on-main disabled:bg-s-off disabled:text-s-off-text ${FOCUS}`;
const H = "text-[17px] font-bold leading-snug";

/** `gone` = AI has taken the button away while it made another page. */
function Bookings({ x, bad, color, gone, kept, onBook, wide }: { x: X; bad: Set<string>; color: string; gone: boolean; /** What is booked, on both screens. */ kept?: string[]; onBook: (b: string[]) => void; wide: boolean }) {
  const times = bad.has("ask") ? DAY : bad.has("missingTime") ? NIGHT.filter((_, i) => i !== 4) : NIGHT;
  const booked = kept || [times[2][0]], [pick, setPick] = useState(""), [saved, setSaved] = useState(false);
  const twice = bad.has("once"), shown = booked.filter((b) => times.some((y) => y[0] === b));
  return (
    <div className={wide ? "grid grid-cols-2 items-start gap-5" : ""}>
      <div><h3 className={H}>{x.of(APP.choose)}</h3>
      <div role="group" className="mt-2 grid grid-cols-2 gap-2">{times.map((h) => { const taken = !twice && booked.includes(h[0]); return (
        <button key={h[0]} type="button" data-time={h[0]} disabled={taken} aria-pressed={pick === h[0]} onClick={() => { setPick(h[0]); setSaved(false); }} className={`min-h-[52px] rounded-xl border-2 py-1 font-semibold leading-snug ${wide ? "px-0.5 text-[15px]" : "px-2"} ${FOCUS} ${pick === h[0] ? "border-s-edge bg-s-warm" : "border-s-line bg-s-soft disabled:bg-s-soft disabled:text-s-quiet"}`}>{x.of(h)}{taken && <span className="block text-[14px] font-normal">{x.of(APP.taken)}</span>}</button>); })}</div>
      {!gone && <button type="button" data-book disabled={!pick} onClick={() => { onBook([...booked, pick]); setPick(""); setSaved(true); }} style={{ background: pick ? color : undefined }} className={`mt-3 ${BIG}`}>{x.of(APP.book)}</button>}
      <p role="status" className={saved ? "mt-2 rounded-xl bg-s-good px-3 py-2 font-semibold text-s-good-text" : ""}>{saved && x.of(APP.booked)}</p></div>
      <div><h3 className={`${wide ? "" : "mt-4"} ${H}`}>{x.of(APP.all)}</h3>
      <ul data-all className="mt-1 divide-y divide-s-line">{times.flatMap((h) => shown.filter((b) => b === h[0]).map((b, i) => <li key={b + i} className="flex items-center gap-2 py-1"><CarIcon size={17} aria-hidden="true" className="text-s-link" />{x.of(h)}</li>))}</ul>
      {bad.has("plan") && <section data-hotel className="mt-4 rounded-xl border border-s-line p-3"><h3 className={`flex items-center gap-2 ${H}`}><Bath size={18} aria-hidden="true" className="text-s-link" />{x.of(APP.hotel)}</h3>
        {[101, 102].map((r) => <div key={r} className={`mt-2 flex items-center justify-between gap-2 ${wide ? "flex-wrap" : ""}`}><span className="leading-snug">{x.of(APP.room).replace("{x}", x.num(r))}</span><button type="button" style={{ color }} className={`min-h-[44px] shrink-0 rounded-lg border-2 border-current px-2 text-[15px] font-bold leading-snug ${FOCUS}`}>{x.of(APP.bookRoom)}</button></div>)}</section>}</div>
    </div>
  );
}

type Row = { name: Pair; key: number; car: number; time: Pair; cleaning?: true };
const ROWS: Row[] = [{ name: ["Sokha", "សុខា"], key: 4, car: 5, time: NIGHT[1] }, { name: CAR_WASH.people.malis.name, key: 7, car: 12, time: NIGHT[3], cleaning: true }, { name: ["Dara", "តារា"], key: 9, car: 18, time: NIGHT[5] }];
function KeyList({ x, bad }: { x: X; bad: Set<string> }) {
  if (bad.has("keyInfo")) return <ul data-keys className="mt-2 divide-y divide-s-line">{ROWS.map((r) => <li key={r.car} className="flex items-center gap-2 py-2 font-semibold"><KeyRound size={17} aria-hidden="true" className="text-s-main" />{x.of(r.name)}</li>)}</ul>;
  return (
    <table data-keys className="mt-2 w-full text-left text-[14px] leading-snug"><thead><tr>{[APP.key, APP.car, APP.time, APP.state].map((h) => <th key={h[0]} scope="col" className="border-b-2 border-s-ink py-1 pr-2">{x.of(h)}</th>)}</tr></thead>
      <tbody>{ROWS.map((r) => <tr key={r.car} className="border-b border-s-line"><td className="py-2 pr-2 text-[17px] font-bold">{x.num(r.car === 18 && bad.has("wrongKey") ? 7 : r.key)}</td><td className="py-2 pr-2">{x.num(r.car)}</td><td className="py-2 pr-2">{x.of(r.time)}</td><td className="py-2">{x.of(r.cleaning && !bad.has("testCase") ? APP.isCleaning : APP.ready)}</td></tr>)}</tbody></table>
  );
}
function Keys({ x, bad, color, team, wide }: { x: X; bad: Set<string>; color: string; team: boolean; wide: boolean }) {
  const [sent, setSent] = useState(false), now = <p className="rounded-xl bg-s-soft px-3 py-2 font-semibold leading-snug">{x.of(APP.now)}</p>;
  if (team) return <div>{now}<h3 className={`mt-4 ${H}`}>{x.of(APP.tonight)}</h3><KeyList x={x} bad={bad} /></div>;
  return (
    <div className={wide ? "grid grid-cols-2 items-start gap-x-5" : ""}>
      <div><h3 className={H}>{x.of(APP.myKey)}</h3>
      <div className="mt-2 overflow-hidden rounded-xl"><Car paint="#F2F5F7" mud /></div></div>
      <div><div className="mt-2">{now}</div>
      <p data-key-state className={`mt-2 rounded-xl px-3 py-2 font-bold leading-snug ${bad.has("testCase") ? "bg-s-good text-s-good-text" : "bg-s-slow"}`}>{x.of(bad.has("testCase") ? APP.keyReady : APP.cleaning)}</p>
      {!bad.has("button") && <><button type="button" data-down onClick={() => setSent(true)} style={{ background: color }} className={`mt-3 ${BIG}`}>{x.of(APP.down)}</button><p role="status" className={sent ? "mt-2 font-semibold text-s-good-text" : ""}>{sent && x.of(APP.sent)}</p></>}</div>
      {bad.has("risks") && <section data-open-list className="col-span-2 mt-4"><h3 className={H}>{x.of(APP.allKeys)}</h3><KeyList x={x} bad={bad} /></section>}
    </div>
  );
}

function Photos({ x, bad, wide }: { x: X; bad: Set<string>; wide: boolean }) {
  const fake = bad.has("real"), dirty = <Car paint="#F2F5F7" mud />, clean = <Car clean paint={fake ? "#C22F2F" : "#F2F5F7"} />, swap = bad.has("swapped");
  const shot = (name: Pair, picture: React.ReactNode, time?: Pair) => <figure key={name[0]} className="overflow-hidden rounded-lg border border-s-line">{picture}<figcaption className="px-2.5 py-1.5 font-semibold leading-snug">{x.of(name)}{time && <span className="block text-[15px] font-normal">{x.of(time)}</span>}</figcaption></figure>;
  return (
    <div>
      <h3 className={H}>{x.of(APP.myCar)}</h3>
      <div data-photos className={`mt-2 grid gap-2.5 ${wide ? "grid-cols-2" : ""}`}>{bad.has("beforeAfter") ? shot(APP.photo, clean) : swap ? [shot(APP.before, clean, NIGHT[5]), shot(APP.after, dirty, NIGHT[3])] : [shot(APP.before, dirty, NIGHT[3]), shot(APP.after, clean, NIGHT[5])]}</div>
      {bad.has("private") && <section data-everybody className="mt-4"><h3 className={H}>{x.of(APP.others)}</h3><div className={`mt-2 grid gap-1.5 ${wide ? "grid-cols-6" : "grid-cols-3"}`}>{[["#2F8FD0", 5], ["#D9A62E", 18], ["#5E8C5A", 21], ["#8C6FB8", 24], ["#B0413E", 30], ["#3D4B5C", 33]].map(([paint, n]) => <figure key={n} className="overflow-hidden rounded-md bg-s-soft"><Car paint={String(paint)} mud /><figcaption className="px-1 text-[13px]">{x.of(APP.carNo).replace("{x}", x.num(n))}</figcaption></figure>)}</div></section>}
    </div>
  );
}

/** `bad` = the flaws of the page that is being built; `made` = the pages that exist; `tint` = AI has changed only the color. */
export default function TheApp({ t, made, building, bad: list, tint }: { t: Words; made: PageId[]; building?: PageId; bad: string[]; tint: boolean }) {
  const [page, setPage] = useState<PageId>(building || made[0]), [lang, setLang] = useState(t.lang), [team, setTeam] = useState(false), [booked, setBooked] = useState<Record<string, string[]>>({});
  const all = new Set(list), bad = page === building ? all : new Set<string>(), english = page === "booking" && bad.has("languages"), km = !english && lang === "km";
  const x: X = { of: (p) => p[km ? 1 : 0], num: (n) => (km ? String(n).replace(/\d/g, (d) => "០១២៣៤៥៦៧៨៩"[+d]) : String(n)) };
  const color = tint ? "var(--s-tick)" : "var(--s-main)", person = CAR_WASH.people;
  const hours = list.includes("ask") ? "day" : "night";
  /** A page that is not made for the phone is small there; on the computer it looks good. */
  const view = (wide: boolean) => (
      <div data-app={wide ? undefined : page} lang={km ? "km" : "en"}>
        <div style={bad.has("phone") && !wide ? { zoom: 0.5 } : undefined} data-small={(bad.has("phone") && !wide) || undefined}>
          <p className="flex items-center gap-2 bg-s-ink px-4 py-2.5 font-bold leading-snug text-s-on-ink"><Moon size={18} aria-hidden="true" className="shrink-0 text-[#FFB27A]" /><span className="min-w-0 flex-1">{x.of(APP.name)}</span>
            {!english && <button type="button" data-app-lang onClick={() => setLang(km ? "en" : "km")} className={`min-h-[32px] shrink-0 rounded-md border border-white/60 px-2 text-[13px] ${FOCUS}`}>{km ? "English" : "ខ្មែរ"}</button>}</p>
          {made.length > 1 && <nav className="grid border-b border-s-line" style={{ gridTemplateColumns: `repeat(${made.length}, 1fr)` }}>{made.map((p) => { const Icon = ICON[p]; return <button key={p} type="button" data-page={p} aria-current={p === page ? "page" : undefined} onClick={() => setPage(p)} className={`flex min-h-[48px] items-center justify-center text-[13px] ${wide ? "gap-2" : "flex-col"} font-semibold leading-tight ${FOCUS} ${p === page ? "border-b-[3px] border-s-main" : ""}`}><Icon size={18} aria-hidden="true" />{x.of(APP[p])}</button>; })}</nav>}
          <div className={wide ? "p-4" : "min-h-[300px] p-3.5"}>{page === "booking" ? <Bookings key={hours} kept={booked[hours]} onBook={(b) => setBooked({ ...booked, [hours]: b })} wide={wide} x={x} bad={bad} color={color} gone={building === "photos" && all.has("short")} /> : page === "keys" ? <Keys x={x} bad={bad} color={color} team={team} wide={wide} /> : <Photos x={x} bad={bad} wide={wide} />}</div>
        </div>
      </div>
  );
  return (
    <div>
      {page === "keys" && <div role="group" aria-label={t.of(SAY.phoneOf)} className="mb-3 flex justify-center gap-1.5">{(["malis", "sophal"] as const).map((p) => <button key={p} type="button" data-screen={p} aria-pressed={team === (p === "sophal")} onClick={() => setTeam(p === "sophal")} className={`flex min-h-[44px] items-center gap-1.5 rounded-full border-2 py-1 pl-1.5 pr-3 text-left text-[15px] font-semibold leading-tight ${FOCUS} ${team === (p === "sophal") ? "border-s-link bg-s-card" : "border-transparent bg-s-card"}`}><Dot of={p} /><span>{t.of(person[p].name)}<span className="block text-[12px] font-normal">{t.of(person[p].role)}</span></span></button>)}</div>}
      <Screens t={t} computer={view(true)} phone={view(false)} />
      {page !== "booking" && <p className="mt-2 text-center text-[14px] text-s-quiet">{t.of(SAY.drawn)}</p>}
    </div>
  );
}
