/* A guest's attendance card at a real web address.
 *
 * The card is drawn in the guest's browser. Browsers inside Telegram,
 * Facebook and WeChat refuse to save a picture that only exists inside the
 * page, but they can save one that has an address. So the page posts the
 * finished PNG here and then saves from this link.
 *
 * POST /api/events/<id>/card/<token> — store the PNG. The token is the random
 *      id kept on the registration, so only a registered guest's page can.
 * GET  /api/events/<id>/card/<token> — show it; ?dl=1 downloads it.
 *      ?c=ABCD only names the file.
 */
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongo";
import { r2Configured, r2Get, r2Put } from "@/lib/r2";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX = 3 * 1024 * 1024;
const TOKEN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
type Ctx = { params: { id: string; token: string } };

const valid = (p: Ctx["params"]) => ObjectId.isValid(p.id) && TOKEN.test(p.token);
const keyOf = (p: Ctx["params"]) => `events/${p.id}/cards/${p.token}.png`;
const bad = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status });

export async function POST(request: Request, { params }: Ctx) {
  if (!valid(params)) return bad("Unknown card.", 404);
  if (!r2Configured()) return bad("File storage is not set up yet.", 503);
  if (Number(request.headers.get("content-length") || 0) > MAX) return bad("Too big.", 413);

  const db = await getDb();
  const reg = await db.collection("event_registrations")
    .findOne({ eventId: params.id, cardToken: params.token }, { projection: { _id: 1 } });
  if (!reg) return bad("Unknown card.", 404);

  const body = await request.arrayBuffer();
  if (body.byteLength > MAX) return bad("Too big.", 413);
  const head = new Uint8Array(body.slice(0, 8));
  if (!PNG.every((b, i) => head[i] === b)) return bad("That is not a card.", 400);

  try {
    await r2Put(keyOf(params), body, "image/png");
  } catch {
    return bad("Could not store the card.", 502);
  }
  return NextResponse.json({ ok: true });
}

export async function GET(request: Request, { params }: Ctx) {
  if (!valid(params) || !r2Configured()) return new NextResponse("Not found", { status: 404 });
  const upstream = await r2Get(keyOf(params)).catch(() => null);
  if (!upstream?.ok || !upstream.body) return new NextResponse("Not found", { status: 404 });
  const q = new URL(request.url).searchParams;
  const code = /^[A-Z]{4}$/.test(q.get("c") || "") ? `-${q.get("c")}` : "";
  return new Response(upstream.body, {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `${q.get("dl") === "1" ? "attachment" : "inline"}; filename="yai-attendance${code}.png"`,
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
      "Cache-Control": "private, no-store",
    },
  });
}
