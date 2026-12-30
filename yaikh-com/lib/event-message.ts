/* The thank-you message for an event sign-up, one text for Telegram and email. Layout as the TexLink team sends it by
 * hand: the three titles, date and time, place, then the ways to join. Pure (no server imports): the Messages tab
 * shows the same text as a sample. */
export type MessageEvent = {
  title?: string; titleEn?: string; titleKm?: string; titleZh?: string; slug?: string;
  venue?: string; mapUrl?: string; time?: string; startTime?: string; endTime?: string;
  sessions?: {
    date: string; endDate?: string; mode?: string; venue?: string; mapUrl?: string;
    time?: string; startTime?: string; endTime?: string;
    join?: { link?: string; meetingId?: string; passcode?: string };
  }[] | null;
};
export type EventMessage = { name: string; code: string; day: string; event: MessageEvent };

const range = (a?: string, b?: string) => [a, b].filter(Boolean).join("–");

/** What that one day looks like: its own session first, the event's own fields if it has none. */
export function dayOf(ev: MessageEvent, day: string) {
  const s = ev.sessions?.find((x) => x.date <= day && day <= (x.endDate || x.date));
  return {
    online: s?.mode === "online",
    venue: s?.venue || ev.venue || "",
    mapUrl: s ? s.mapUrl || "" : ev.mapUrl || "",
    time: s?.time || range(s?.startTime, s?.endTime) || ev.time || range(ev.startTime, ev.endTime),
    join: s?.join,
  };
}

/** When that day starts, on the Phnom Penh clock. */
export function startsAt(ev: MessageEvent, day: string): number {
  const hm = dayOf(ev, day).time.match(/\d{1,2}:\d{2}/)?.[0]?.padStart(5, "0") || "00:00";
  return Date.parse(`${day}T${hm}:00+07:00`);
}

function dateLabel(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  const p = (o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-GB", { ...o, timeZone: "UTC" });
  return `${p({ weekday: "short" })} ${p({ day: "numeric" })} ${p({ month: "long" })} ${p({ year: "numeric" })}`;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function eventMessage(m: EventMessage) {
  const ev = m.event;
  const d = dayOf(ev, m.day);
  const en = ev.titleEn || ev.title || "Yai event";
  const thanks = [`សូមអរគុណ ${m.name}! អ្នកបានចុះឈ្មោះរួចហើយ។`, "Thank you for registering. · 感谢您的报名。"];
  const titles = [ev.titleKm, en, ev.titleZh].filter((t, i, a): t is string => !!t && a.indexOf(t) === i);
  const when = `📅 ${dateLabel(m.day)}${d.time ? ` · 🕘 ${d.time}` : ""}`;
  const info: string[] = [when, `${d.online ? "💻" : "📍"} ${d.venue || (d.online ? "Online" : "To be announced")}`];
  if (d.online && d.join?.link) info.push(`Join: ${d.join.link}`);
  if (d.online && d.join?.meetingId) info.push(`Meeting ID: ${d.join.meetingId}`);
  if (d.online && d.join?.passcode) info.push(`Passcode: ${d.join.passcode}`);
  if (!d.online && d.mapUrl) info.push(`Map: ${d.mapUrl}`);
  if (!d.online && m.code) info.push(`លេខកូដចូល · Check-in code: ${m.code}`);
  const line = (l: string) => esc(l).replace(/https:\/\/[^\s&]+(?:&amp;[^\s&]+)*/g, (u) => `<a href="${u}" style="color:#2563eb">${u}</a>`);
  return {
    subject: `${en} · ${dateLabel(m.day)}`,
    text: [...thanks, "", ...titles, ...info].join("\n"),
    html: `<!doctype html><html><body style="margin:0;background:#f4f1ea"><div style="max-width:560px;margin:0 auto;padding:24px;font-family:'Noto Sans Khmer','Khmer OS Battambang',Inter,Arial,sans-serif;font-size:15px;line-height:1.6;color:#0A1F47"><div style="background:#fff;border:1px solid #e5e1d8;border-radius:16px;padding:24px"><p style="margin:0 0 16px">${thanks.map(line).join("<br>")}</p><p style="margin:0 0 12px;font-size:17px;font-weight:700">${titles.map(line).join("<br>")}</p><p style="margin:0">${info.map(line).join("<br>")}</p></div><p style="margin:12px 0 0;font-size:12px;color:#6b7280;text-align:center">TexLink · YAI. You get this email because you registered with this address on yaikh.com.</p></div></body></html>`,
  };
}
