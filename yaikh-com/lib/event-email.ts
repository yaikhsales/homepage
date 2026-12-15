import "server-only";
/* Event sign-up confirmation, sent from ecom@yaikh.com.
 *
 * Only goes to people who left an email. It never holds up the sign-up:
 * the route fires it after the row is saved and records the outcome on the
 * registration (`confirmEmail`), so a mail problem shows in the registry
 * instead of failing the guest's form. Khmer above English, as on every
 * Yai page.
 */
import { IntegrationUnavailableError, MicrosoftGraphError, sendEcomMail } from "@/lib/subscription-email";

type Ev = {
  title?: string;
  titleEn?: string;
  titleKm?: string;
  slug?: string;
  venue?: string;
  mapUrl?: string;
  time?: string;
  startTime?: string;
  endTime?: string;
};

export type EventConfirmation = {
  regId: string;
  to: string;
  name: string;
  code: string;
  day: string; // YYYY-MM-DD
  event: Ev;
};

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function dayLabel(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

export function buildEventConfirmation(c: EventConfirmation) {
  const ev = c.event;
  const en = ev.titleEn || ev.title || "Yai event";
  const km = ev.titleKm || "";
  const when = [dayLabel(c.day), ev.time || [ev.startTime, ev.endTime].filter(Boolean).join("–")].filter(Boolean).join(" · ");
  const page = ev.slug ? `https://yaikh.com/${encodeURIComponent(ev.slug)}` : "https://yaikh.com";
  const subject = `Registered: ${en} · code ${c.code}`;

  const row = (label: string, value: string) =>
    `<tr><td style="padding:6px 12px 6px 0;color:#6b7280;font-size:13px;vertical-align:top">${label}</td><td style="padding:6px 0;font-size:15px;color:#111827">${value}</td></tr>`;

  const html = `<!doctype html><html><body style="margin:0;background:#f4f1ea;font-family:'Noto Sans Khmer','Khmer OS Battambang',Inter,Arial,sans-serif">
<div style="max-width:560px;margin:0 auto;padding:24px">
 <div style="background:#ffffff;border-radius:16px;padding:28px;border:1px solid #e5e1d8">
  <p style="margin:0 0 4px;font-size:13px;color:#ea580c;font-weight:700;letter-spacing:.04em">YAI · យ៉ៃ</p>
  <p style="margin:0 0 2px;font-size:15px;color:#111827">សូមអរគុណ ${esc(c.name)} — ការចុះឈ្មោះរបស់អ្នកបានទទួលហើយ។</p>
  <p style="margin:0 0 18px;font-size:15px;color:#111827">Thank you ${esc(c.name)} — your registration is confirmed.</p>
  ${km ? `<p style="margin:0 0 2px;font-size:18px;font-weight:700;color:#111827">${esc(km)}</p>` : ""}
  <p style="margin:0 0 18px;font-size:18px;font-weight:700;color:#111827">${esc(en)}</p>
  <table style="border-collapse:collapse;margin-bottom:20px">
   ${row("ថ្ងៃ · Day", esc(when))}
   ${ev.venue ? row("ទីកន្លែង · Venue", esc(ev.venue) + (ev.mapUrl ? ` · <a href="${esc(ev.mapUrl)}" style="color:#2563eb">Map</a>` : "")) : ""}
  </table>
  <div style="text-align:center;background:#fff7ed;border:1px dashed #fb923c;border-radius:12px;padding:18px">
   <p style="margin:0 0 4px;font-size:13px;color:#9a3412">លេខកូដចូល · Check-in code</p>
   <p style="margin:0;font-family:Menlo,Consolas,monospace;font-size:36px;font-weight:800;letter-spacing:.18em;color:#ea580c">${esc(c.code)}</p>
   <p style="margin:8px 0 0;font-size:13px;color:#6b7280">បង្ហាញលេខកូដនេះនៅច្រកចូល · Show this code at the door.</p>
  </div>
  <p style="margin:20px 0 0;font-size:13px;color:#6b7280">Event page: <a href="${esc(page)}" style="color:#2563eb">${esc(page.replace("https://", ""))}</a></p>
 </div>
 <p style="margin:14px 0 0;font-size:12px;color:#9ca3af;text-align:center">You get this email because you registered with this address on yaikh.com.</p>
</div></body></html>`;

  const text = [
    `Thank you ${c.name} — your registration is confirmed.`,
    km, en, when, ev.venue ? `Venue: ${ev.venue}${ev.mapUrl ? ` (${ev.mapUrl})` : ""}` : "",
    `Check-in code: ${c.code} — show this code at the door.`,
    page,
  ].filter(Boolean).join("\n");

  return { subject, html, text };
}

/** Never throws: returns what to record on the registration. */
export async function sendEventConfirmation(c: EventConfirmation) {
  const { subject, html, text } = buildEventConfirmation(c);
  try {
    await sendEcomMail({
      to: c.to,
      subject,
      html,
      text,
      idempotencyKey: `event-reg-${c.regId}-${c.code}-${c.day}`,
    });
    return { sentAt: new Date(), to: c.to };
  } catch (err) {
    const error =
      err instanceof IntegrationUnavailableError ? "not_configured"
      : err instanceof MicrosoftGraphError ? `${err.status}:${err.code}`
      : "error";
    return { failedAt: new Date(), to: c.to, error };
  }
}
