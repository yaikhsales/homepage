/* POST /api/events/<id>/register — public event sign-up.
 *
 * This is the one route in the events feature with NO session gate: it is
 * what a QR code on a printed handout leads to, and the people scanning it
 * are guests, not staff. Everything it writes is therefore treated as
 * untrusted input and length-capped.
 *
 * Writes Mongo `yaikh.event_registrations`. These rows hold personal data
 * (name, and whichever of email / phone / telegram the person gave), so the
 * registry that reads them back stays behind the session gate.
 */
import { matchRegistration } from "@/lib/registration-match";
import { dayIsOver } from "@/lib/event-sessions";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { randomBytes, randomUUID } from "crypto";
import { getDb } from "@/lib/mongo";
import { sendEventConfirmation } from "@/lib/event-email";
import { sendEventTelegram } from "@/lib/event-telegram";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CONTACT_METHODS = ["email", "sms", "phone", "telegram"] as const;
type ContactMethod = (typeof CONTACT_METHODS)[number];

function clean(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/** "012 345 678" / "85512345678" / "0085512345678" → "+85512345678".
 *  Numbers with another country code keep it; Cambodia is the default. */
function toE164(raw: string): string {
  if (!raw) return "";
  let d = raw.replace(/[^\d+]/g, "");
  if (d.startsWith("00")) d = `+${d.slice(2)}`;
  if (d.startsWith("+")) return `+${d.slice(1).replace(/\D/g, "")}`;
  if (d.startsWith("855")) return `+${d}`;
  if (d.startsWith("0")) return `+855${d.slice(1)}`;
  return `+855${d}`;
}

export async function POST(request: Request, { params }: { params: { id: string } }) {
  if (!ObjectId.isValid(params.id)) {
    return NextResponse.json({ ok: false, error: "Unknown event." }, { status: 404 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400 });
  }

  // Honeypot: a real person never fills a field they cannot see. Answer as if
  // it worked so a bot learns nothing from the difference.
  if (clean(body.website, 80)) {
    return NextResponse.json({ ok: true, registered: true });
  }

  const name = clean(body.name, 120);
  const email = clean(body.email, 200).toLowerCase();
  const phone = toE164(clean(body.phone, 40));
  const tgRaw = clean(body.telegram, 80);
  // A Telegram contact may be a phone number; keep it in the same +855
  // form as the phone field so a later Telegram lookup can use either.
  const telegram = /^[+\d][\d\s\-().]*$/.test(tgRaw) ? toE164(tgRaw) : tgRaw.replace(/^@/, "");
  const chosenDate = clean(body.chosenDate, 10);
  const note = clean(body.note, 500);

  if (name.length < 2) {
    return NextResponse.json({ ok: false, error: "Please tell us your name." }, { status: 400 });
  }
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json({ ok: false, error: "That email does not look right." }, { status: 400 });
  }
  if (!email && !phone && !telegram) {
    return NextResponse.json(
      { ok: false, error: "Leave an email, phone number or Telegram so we can reach you." },
      { status: 400 }
    );
  }

  // Explicit permission: which channels the person agreed to be contacted on.
  const VIA = ["email", "telegram", "phone"] as const;
  const contactVia = Array.isArray(body.contactVia)
    ? Array.from(new Set(body.contactVia.map((v) => clean(v, 20)).filter((v) => (VIA as readonly string[]).includes(v))))
    : [];
  if (contactVia.length === 0) {
    return NextResponse.json(
      { ok: false, error: "Tick at least one way we may contact you." },
      { status: 400 }
    );
  }
  // A ticked channel is only usable if they left the detail for it.
  const lacking = contactVia.find(
    (v) => (v === "email" && !email) || (v === "telegram" && !telegram) || (v === "phone" && !phone)
  );
  if (lacking) {
    const need = lacking === "email" ? "your email" : lacking === "telegram" ? "your Telegram username" : "your phone number";
    return NextResponse.json(
      { ok: false, error: `You ticked ${lacking} — please add ${need}.` },
      { status: 400 }
    );
  }

  const contactMethod = contactVia[0] as ContactMethod;

  try {
    const db = await getDb();
    const event = await db.collection("task_events").findOne({ _id: new ObjectId(params.id) });
    if (!event) {
      return NextResponse.json({ ok: false, error: "Unknown event." }, { status: 404 });
    }

    // The days this event runs. A multi-day event must have at least one
    // ticked; only real days of the event are kept.
    const first = String(event.date);
    const last = event.endDate && String(event.endDate) > first ? String(event.endDate) : first;
    const asked = Array.isArray(body.attendDays) ? body.attendDays : chosenDate ? [chosenDate] : [];
    const attendDays = Array.from(new Set(asked.map((d: unknown) => clean(d, 10))))
      .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= first && d <= last)
      .filter((d) => !Array.isArray(event.dates) || event.dates.length < 2 || event.dates.includes(d))
      .sort();
    if (last > first && attendDays.length === 0) {
      return NextResponse.json({ ok: false, error: "Tick the day you will attend." }, { status: 400 });
    }
    if (attendDays.length === 0) attendDays.push(first);
    // One registration is one day's seat.
    attendDays.splice(1);
    const date = attendDays[0];

    // Recovering a lost card: the same person, same event and same day gets
    // the code they already have instead of a second seat. A sign-up for
    // another session of the event is a separate seat with its own code.
    const regs = db.collection("event_registrations");
    const sameDay = await regs
      .find({ eventId: params.id, $or: [{ chosenDate: date }, { attendDays: date }] })
      .project({ name: 1, email: 1, phone: 1, telegram: 1, checkInCode: 1, cardToken: 1 })
      .toArray();
    const m = matchRegistration(name, { email, phone, telegram }, sameDay);
    const mode = clean(body.mode, 10) === "recover" ? "recover" : "new";

    if (mode === "recover") {
      // The card goes back only when the name and a contact both match.
      const reg = m.kind === "exact" || (m.kind === "partial" && m.matched.includes("name")) ? m.reg : null;
      if (!reg || typeof reg.checkInCode !== "string" || !reg.checkInCode) {
        return NextResponse.json({ ok: false, notFound: true }, { status: 404 });
      }
      // Sign-ups from before cards had an address get their token here.
      const cardToken = typeof reg.cardToken === "string" && reg.cardToken ? reg.cardToken : randomUUID();
      await regs.updateOne({ _id: reg._id }, { $set: { recoveredAt: new Date(), cardToken } });
      return NextResponse.json({
        ok: true, registered: true, recovered: true, attendDays: [date],
        checkInCode: reg.checkInCode, name: String(reg.name || name), cardToken,
      });
    }

    // No new seat on a day that has finished (the form locks it too).
    if (dayIsOver(date, event as never)) {
      return NextResponse.json(
        { ok: false, dayOver: true, error: "This day is finished. Please pick a coming day." },
        { status: 409 }
      );
    }

    // A new sign-up that shares a contact with one already on this day asks
    // once ("are you sure?"); "no" saves it — one phone may sign up two people.
    if (m.kind !== "none" && clean(body.confirm, 10) !== "new") {
      return NextResponse.json({ ok: false, maybeRegistered: true });
    }

    // Check-in code: four letters, unique within this event. No I or O,
    // which read as 1 and 0 at the door.
    const identity = email || phone || telegram;
    let checkInCode = "";
    for (let i = 0; !checkInCode && i < 20; i++) {
      const bytes = randomBytes(4);
      const code = Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
      if (!(await regs.findOne({ eventId: params.id, checkInCode: code }, { projection: { _id: 1 } }))) {
        checkInCode = code;
      }
    }
    if (!checkInCode) throw new Error("Could not make a check-in code. Please try again.");

    const cardToken = randomUUID();
    const inserted = await regs.insertOne({
      eventId: params.id,
      eventTitle: event.title,
      identity,
      name,
      email,
      phone,
      telegram,
      contactMethod,
      contactVia,
      chosenDate: date,
      attendDays,
      note,
      checkInCode,
      cardToken,
      createdAt: new Date(),
      updatedAt: new Date(),
      status: "new",
    });

    // Confirmation email from ecom@yaikh.com when they left an address. Not
    // awaited: the guest's form never waits on Outlook. The outcome lands on
    // the row as `confirmEmail` so the registry can show sent / failed.
    if (email) {
      const saved = { _id: inserted.insertedId };
      {
        void sendEventConfirmation({
          regId: String(saved._id),
          to: email,
          name,
          code: checkInCode,
          day: date,
          event: event as Record<string, string>,
        })
          .then((confirmEmail) => regs.updateOne({ _id: saved._id }, { $set: { confirmEmail } }))
          .catch(() => {});
      }
    }

    // Telegram confirmation from the TexLink account (user API, not a bot):
    // to the @username / number they gave, else to their phone number if it
    // has Telegram. Not awaited; queued and paced inside sendEventTelegram.
    const tgTo = telegram || (contactVia.includes("phone") ? phone : "");
    if (tgTo) {
      const id = inserted.insertedId;
      void sendEventTelegram({ to: tgTo, name, code: checkInCode, day: date, event: event as never })
        .then((confirmTelegram) => regs.updateOne({ _id: id }, { $set: { confirmTelegram } }))
        .catch(() => {});
    }

    return NextResponse.json({ ok: true, registered: true, attendDays, checkInCode, name, cardToken });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
