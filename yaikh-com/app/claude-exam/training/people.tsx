"use client";

/* The message inbox of our practices: who writes, on which app. The app marks are small labels next to a name, in our own look; no
 * message is real. Every message is its own text, so that a voice can read it later. */
import type { Pair } from "@/lib/exam-training";
import { FOCUS, type Words } from "./shared";
import { LABELS, PEOPLE, type PersonId } from "./people-words";

const MARKS = {
  Telegram: ["#229ED9", "M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"],
  WhatsApp: ["#1FAF55", "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"],
  Facebook: ["#0866FF", "M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"],
} as const;
const COLOUR: Record<PersonId, string> = { sokha: "bg-[#7A3E12]", vanna: "bg-[#2C5F7C]", bopha: "bg-[#8A2C5B]", rithy: "bg-[#3F4A1F]", malis: "bg-[#6B2F8A]", piseth: "bg-[#0F6B5C]", sophal: "bg-[#8A4B0F]", yai: "bg-s-ink" };

/** The person's letter with the mark of the app in the corner; Yai has our own logo. */
function Face({ of, t, small }: { of: PersonId; t: Words; small?: boolean }) {
  const p = PEOPLE[of], size = small ? "h-8 w-8" : "h-10 w-10";
  // eslint-disable-next-line @next/next/no-img-element
  if (p.app === "Yai") return <span className={`grid ${size} shrink-0 place-items-center rounded-full bg-s-ink`}><img src="/images/yai-mark.svg" alt="" className="w-[62%]" /></span>;
  return (
    <span aria-hidden="true" className={`relative grid ${size} shrink-0 place-items-center rounded-full text-[17px] font-bold leading-none text-white ${COLOUR[of]}`}>{p.name[0][0]}
      <svg viewBox="0 0 24 24" className="absolute -bottom-1 -right-1.5 h-[20px] w-[20px] rounded-full bg-s-card p-[1.5px]"><path fill={MARKS[p.app][0]} d={MARKS[p.app][1]} /></svg>
    </span>
  );
}

/** One message in the list. `fresh` = just arrived. */
export function Msg({ from, about, text, t, fresh, children }: { from: PersonId; /** Another job than in the inbox of the coffee shop. */ about?: Pair; text: Pair | string; t: Words; fresh?: boolean; children?: React.ReactNode }) {
  const p = PEOPLE[from], yai = from === "yai";
  return (
    <figure data-from={from} className="flex gap-3">
      <Face of={from} t={t} />
      <div className={`min-w-0 flex-1 rounded-2xl rounded-tl-md border px-3.5 py-2 ${yai ? "border-s-link bg-s-card" : fresh ? "border-s-edge bg-s-warm" : "border-s-line bg-s-card"}`}>
        <figcaption className="flex flex-wrap items-baseline gap-x-2 leading-snug"><b className="text-[16px]">{t.of(p.name)}</b><span className="text-[14px] text-s-quiet">{t.of(about || p.about)}{!yai && <span lang="en"> · {p.app}</span>}</span></figcaption>
        <blockquote className="mt-0.5">{typeof text === "string" ? text : t.of(text)}</blockquote>
        {children}
      </div>
    </figure>
  );
}

/** On a phone only one tower is open. Yai's words stay with the student there, in their own place above the tower. */
export const Guide = ({ text, t, children }: { text: Pair; t: Words; children?: React.ReactNode }) => (
  <div data-guide role="status" className="flex gap-2.5 border-b border-s-line bg-s-soft px-3 py-2 min-[700px]:hidden"><Face of="yai" t={t} small /><div className="min-w-0 flex-1 text-[16px] leading-snug"><p className={t.km ? "leading-[1.7]" : ""}>{t.of(text)}</p>{children}</div></div>
);

/** The answer to "Did you see the change?" */
export const Seen = ({ t, onSeen, onAgain }: { t: Words; onSeen: () => void; onAgain: () => void }) => (
  <div className="mt-2 flex flex-wrap gap-2">
    <button type="button" onClick={onSeen} className={`min-h-[44px] rounded-full bg-s-main px-4 text-[16px] font-bold leading-snug text-s-on-main hover:bg-s-main-over ${FOCUS}`}>{t.of(LABELS.seen)}</button>
    <button type="button" onClick={onAgain} className={`min-h-[44px] rounded-full border-2 border-s-ink bg-s-card px-4 text-[16px] font-bold leading-snug ${FOCUS}`}>{t.of(LABELS.again)}</button>
  </div>
);

/** The small face of Yai, for a question inside another tower. */
export const YAI_FACE = () => <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-s-ink">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/images/yai-mark.svg" alt="Yai" className="w-[62%]" /></span>;
