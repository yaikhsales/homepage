"use client";

/* The app that the student plans. It starts with a simple booking page; in part 3 every person gets an own screen, and a tick in the plan
 * changes it at once; in part 5 it grows. Nothing leaves the browser: no real booking, key, message, video or photo. */
import { useState } from "react";
import { CalendarCheck, Camera, Images, KeyRound, ListOrdered, type LucideIcon, Moon, Navigation, Sparkles, TrendingUp, Truck, Video } from "lucide-react";
import { Screens } from "../screens";
import { FOCUS, type Words } from "../shared";
import { CAR_WASH, type Person } from "./content";
import { SAY } from "./words";

/** A booking is "night hour": "0 11" = tonight at 11. Somebody already has 10 o'clock tonight and 9 o'clock tomorrow. */
export const FIRST_BOOKINGS = ["0 10", "1 9"];
const HOURS = [9, 10, 11, 12, 1, 2, 3], NIGHTS = [SAY.tonight, SAY.tomorrow], INFO = CAR_WASH.part3.screens.info;
const ICONS: Record<string, LucideIcon> = { myBooking: CalendarCheck, myPhotos: Camera, allPhotos: Images, allBookings: ListOrdered, nextCar: Truck, comingDown: Navigation, keyList: KeyRound, income: TrendingUp };
export const FACE: Record<Person, string> = { malis: "bg-[#6B2F8A]", vanna: "bg-[#2C5F7C]", piseth: "bg-[#0F6B5C]", sophal: "bg-[#8A4B0F]", rithy: "bg-[#3F4A1F]" };
export const Dot = ({ of }: { of: Person }) => <span aria-hidden="true" className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[14px] font-bold leading-none text-white ${FACE[of]}`}>{CAR_WASH.people[of].name[0][0]}</span>;

/** A car in a drawing. `mud` = dirty, also with an own paint. */
export function Car({ clean, paint, mud = !clean && !paint }: { clean?: boolean; paint?: string; mud?: boolean }) {
  const body = paint || (clean ? "#2F8FD0" : "#8A8577"), glass = clean || paint ? "#DDF3FF" : "#B9B3A2";
  return (
    <svg viewBox="0 0 200 110" aria-hidden="true" className="w-full">
      <rect width="200" height="110" fill="#14264D" /><path d="M0 88h200v22H0z" fill="#0A1733" /><circle cx="176" cy="20" r="8" fill="#F5E9B8" />
      <path d="M22 80V64c0-6 4-10 11-11l20-4 18-18c3-3 7-5 12-5h38c6 0 11 2 15 6l16 17 19 4c7 2 11 6 11 13v14z" fill={body} />
      <path d="M67 48l12-12c2-2 4-3 7-3h13v15zM106 33h14c4 0 7 1 10 4l10 11h-34z" fill={glass} />
      <circle cx="59" cy="82" r="13" fill="#0B1020" /><circle cx="59" cy="82" r="6" fill={clean ? "#D7E1EA" : "#7A7466"} /><circle cx="145" cy="82" r="13" fill="#0B1020" /><circle cx="145" cy="82" r="6" fill={clean ? "#D7E1EA" : "#7A7466"} />
      {clean ? <g fill="#fff"><path d="M92 58l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM160 56l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500zM38 58l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500z" /></g>
        : mud && <g fill="#5B4A33" opacity=".85"><circle cx="40" cy="67" r="5" /><circle cx="50" cy="60" r="3" /><circle cx="86" cy="70" r="6" /><circle cx="97" cy="63" r="3" /><circle cx="118" cy="69" r="5" /><circle cx="166" cy="66" r="4" /><path d="M72 45l6-5 3 4-7 3zM112 40l7-3 2 5-8 2z" /></g>}
    </svg>
  );
}

function Booking({ t, booked, onBook, wide }: { t: Words; booked: string[]; onBook: (x: string) => void; /** On the computer: the page has it alone, or beside other things. */ wide?: "alone" | "beside" }) {
  const [night, setNight] = useState(0), [hour, setHour] = useState<number>(), [answer, setAnswer] = useState<{ ok: boolean; hour: number; night: number }>();
  const clock = (h: number) => t.of(SAY.oclock).replace("{x}", t.num(h)), has = (h: number) => booked.includes(`${night} ${h}`);
  const pick = (n: number, h?: number) => { setNight(n); setHour(h); setAnswer(undefined); };
  return (
    <div>
      <div role="group" className="grid grid-cols-2 gap-2">{NIGHTS.map((n, i) => <button key={n[0]} type="button" aria-pressed={night === i} onClick={() => pick(i)} className={`min-h-[48px] rounded-xl border-2 font-bold leading-snug ${wide ? "px-1 text-[15px]" : "px-2"} ${FOCUS} ${night === i ? "border-s-ink bg-s-ink text-s-on-ink" : "border-s-line bg-s-card"}`}>{t.of(n)}</button>)}</div>
      <div role="group" className={`mt-3 grid gap-2 ${wide === "alone" ? "grid-cols-4" : "grid-cols-2"}`}>{HOURS.map((h) => <button key={h} type="button" data-hour={h} data-taken={has(h) || undefined} aria-pressed={hour === h} onClick={() => pick(night, h)} className={`min-h-[52px] rounded-xl border-2 py-1 font-semibold leading-snug ${wide ? "px-0.5 text-[15px]" : "px-2"} ${FOCUS} ${hour === h ? "border-s-edge bg-s-warm" : has(h) ? "border-s-line bg-s-soft text-s-quiet" : "border-s-line bg-s-soft"}`}>{clock(h)}{has(h) && <span className="block text-[14px] font-normal">{t.of(SAY.taken)}</span>}</button>)}</div>
      <button type="button" data-book disabled={!hour} onClick={() => { const x = `${night} ${hour}`, ok = !booked.includes(x); setAnswer({ ok, hour: hour!, night }); if (ok) onBook(x); }} className={`mt-3 min-h-[52px] w-full rounded-xl bg-s-main px-3 py-2 font-bold leading-snug text-s-on-main hover:bg-s-main-over disabled:bg-s-off disabled:text-s-off-text ${FOCUS}`}>{t.of(night ? SAY.bookTomorrow : SAY.book)}</button>
      <p role="status" className={`rounded-xl px-3.5 font-semibold ${answer ? `mt-3 py-2 ${answer.ok ? "bg-s-good text-s-good-text" : "bg-s-bad text-s-bad-text"}` : ""}`}>{answer && (answer.ok ? t.of(SAY.booked).replace("{x}", `${t.of(NIGHTS[answer.night])}, ${clock(answer.hour)}`) : t.of(SAY.notFree))}</p>
    </div>
  );
}

/** What one entry of a person's screen shows. `keeper` = who takes care of the keys in the plan. */
function Block({ id, t, booked, onBook, keeper, wide }: { wide?: "alone" | "beside"; id: string; t: Words; booked: string[]; onBook: (x: string) => void; keeper?: string }) {
  const [sent, setSent] = useState(false), tonight = HOURS.filter((h) => booked.includes(`0 ${h}`)), clock = (h: number) => t.of(SAY.oclock).replace("{x}", t.num(h));
  if (id === "myBooking") return <Booking t={t} booked={booked} onBook={onBook} wide={wide} />;
  if (id === "myPhotos") return <div className="grid grid-cols-2 gap-2">{[SAY.before, SAY.after].map((x, i) => <figure key={x[0]} className="overflow-hidden rounded-lg border border-s-line"><Car clean={i === 1} /><figcaption className="px-2 py-1 text-[15px] font-semibold leading-snug">{t.of(x)}</figcaption></figure>)}
    <p className="col-span-2 flex w-fit items-center gap-2 rounded-full bg-s-bad px-3 py-1 text-[15px] font-bold leading-snug text-s-bad-text"><Video size={17} aria-hidden="true" />{t.of(SAY.video)}</p></div>;
  if (id === "allPhotos") return <div className="grid grid-cols-3 gap-1.5">{["#2F8FD0", "#B23A3A", "#D9A62E", "#5E8C5A", "#8C6FB8", "#C9CFD6"].map((x) => <span key={x} className="overflow-hidden rounded-md"><Car paint={x} /></span>)}</div>;
  if (id === "allBookings") return <ul className="divide-y divide-s-line text-[16px]">{HOURS.map((h) => <li key={h} className="flex justify-between gap-3 py-1 leading-snug"><span>{clock(h)}</span><span className={tonight.includes(h) ? "font-bold" : "text-s-quiet"}>{t.of(tonight.includes(h) ? SAY.taken : SAY.free)}</span></li>)}</ul>;
  if (id === "nextCar") return <div className="flex items-center gap-3"><span className="w-24 shrink-0 overflow-hidden rounded-lg"><Car /></span><b>{clock(tonight[0])}</b></div>;
  if (id === "comingDown") return <><button type="button" data-down onClick={() => setSent(true)} className={`min-h-[52px] w-full rounded-xl bg-s-main px-3 py-2 font-bold leading-snug text-s-on-main hover:bg-s-main-over ${FOCUS}`}>{t.of(INFO.find((x) => x.id === id)!.text).replace(/^[^"«]*["«]|["»]$/g, "")}</button><p role="status" className={sent ? "mt-2 font-semibold text-s-good-text" : ""}>{sent && t.of(SAY.sent)}</p></>;
  if (id === "keyList") return <ul className="space-y-1.5 text-[16px]">{tonight.map((h) => <li key={h} className="flex items-center gap-2 leading-snug"><KeyRound size={17} aria-hidden="true" className="shrink-0 text-s-main" />{clock(h)}{keeper && <span className="ml-auto font-semibold">{keeper}</span>}</li>)}</ul>;
  return <p className="flex items-center gap-2.5 font-semibold leading-snug"><TrendingUp size={22} aria-hidden="true" className="shrink-0 text-s-good-text" />{t.of(SAY.cleanings).replace("{x}", t.num(tonight.length))}</p>;
}

/** Without `person` there is only the first simple booking page. `grown` = what the student wants to add now, with the result of the plan. */
export function CarWashApp({ t, booked, onBook, person, persons, info, onPerson, keeper, grown }: {
  t: Words; booked: string[]; onBook: (x: string) => void; person?: Person; persons: Person[]; info: string[]; onPerson: (p: Person) => void; keeper?: string; grown: { title: string; text: string }[];
}) {
  const shown = INFO.filter((x) => info.includes(x.id)), drawn = info.includes("myPhotos") || info.includes("allPhotos");
  const view = (wide: boolean) => (
    <div data-phone={wide ? undefined : person}>
        <p className="flex items-center gap-2 bg-s-ink px-4 py-2.5 font-bold leading-snug text-s-on-ink"><Moon size={18} aria-hidden="true" className="shrink-0 text-[#FFB27A]" />{t.of(["Night car wash", "លាងរថយន្តពេលយប់"])}</p>
        <div className={`p-3.5 ${person && !wide ? "min-h-[300px]" : ""} ${wide && shown.length + (grown.length ? 1 : 0) > 1 ? "columns-2 gap-4 [&>section]:mb-4 [&>section]:break-inside-avoid" : "space-y-4"}`}>
          {!person && <Booking t={t} booked={booked} onBook={onBook} wide={wide ? "alone" : undefined} />}
          {person && !shown.length && !grown.length && <p className="pt-20 text-center text-s-quiet">{t.of(SAY.emptyScreen).replace("{x}", t.of(CAR_WASH.people[person].name))}</p>}
          {grown.length > 0 && <section data-grown><h3 className="mb-2 flex items-center gap-2 font-bold leading-snug text-s-link"><Sparkles size={18} aria-hidden="true" className="shrink-0" />{t.of(SAY.newInApp)}</h3><ul className="space-y-2">{grown.map((x) => <li key={x.title} className="rounded-xl border border-s-line bg-s-soft px-3 py-2 text-[16px]"><b className="block leading-snug">{x.title}</b><span className="mt-1 block">{x.text}</span></li>)}</ul></section>}
          {person && shown.map((x) => { const Icon = ICONS[x.id]; return (
            <section key={person + x.id} data-info={x.id} className="motion-safe:animate-[rise_.35s_ease-out]"><h3 className="mb-2 flex items-start gap-2 text-[16px] font-bold leading-snug text-s-link"><Icon size={18} aria-hidden="true" className="mt-0.5 shrink-0" />{t.of(x.text)}</h3><Block id={x.id} t={t} booked={booked} onBook={onBook} keeper={keeper} wide={!wide ? undefined : shown.length + (grown.length ? 1 : 0) === 1 ? "alone" : "beside"} /></section>); })}
        </div>
    </div>
  );
  return (
    <div>
      {person && <div role="group" aria-label={t.of(CAR_WASH.part3.screens.task)} className="mb-3 flex flex-wrap justify-center gap-1.5">{persons.map((p) => <button key={p} type="button" data-screen-of={p} aria-pressed={p === person} onClick={() => onPerson(p)} className={`flex min-h-[44px] items-center gap-1.5 rounded-full border-2 py-1 pl-1.5 pr-3 text-[15px] font-semibold leading-snug ${FOCUS} ${p === person ? "border-s-link bg-s-card" : "border-transparent bg-s-card"}`}><Dot of={p} />{t.of(CAR_WASH.people[p].name)}</button>)}</div>}
      <Screens t={t} computer={view(true)} phone={view(false)} />
      {person && drawn && <p className="mt-2 text-center text-[14px] text-s-quiet">{t.of(SAY.drawn)}</p>}
    </div>
  );
}
