/* POST /api/site-chat { messages: [{from:"user"|"yai", text}], path, section, lang } → { ok, reply, go?, block? }
 * The "Chat with us" assistant on yaikh.com, answered by the M4 (lib/site-chat.ts). Conversations are not stored here;
 * a visitor who wants a person sends the form (/api/contact-chat). */
import { NextResponse } from "next/server";
import { rateOk } from "@/lib/join-server";
import { answerVisitor, chatLang, slowReply, type Go, type Turn } from "@/lib/site-chat";
import type { Block } from "@/lib/yai-catalog";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

let busy = 0;
const MAX_BUSY = 4; // the M4 also serves the demo: never let this chat fill it
const seen = new Map<string, { at: number; body: { reply: string; go?: Go; block?: Block } }>();

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  const turns: Turn[] = (Array.isArray(b?.messages) ? b.messages : []).slice(-12)
    .map((m: { from?: string; text?: unknown }) => ({ from: m?.from === "yai" ? "yai" : "user", text: String(m?.text ?? "").trim().slice(0, 800) }) as Turn)
    .filter((t: Turn) => t.text);
  if (!turns.length || turns[turns.length - 1].from !== "user") return NextResponse.json({ ok: false, error: "empty" }, { status: 400 });
  const path = /^\/[\w\-/]{0,90}$/.test(String(b?.path)) ? String(b.path) : "/";
  const section = /^[a-z]{0,20}$/.test(String(b?.section)) ? String(b.section) : "";
  const siteLang = /^(en|km|zh|ja|ko|bn|hi|vi)$/.test(String(b?.lang)) ? String(b.lang) : "en";
  const cc = req.headers.get("cf-ipcountry") || "", country = /^[A-Z]{2}$/.test(cc) && cc !== "XX" ? cc : "";
  const last = turns[turns.length - 1].text;
  const lang = chatLang(last, siteLang);

  // { quick: true }: the card for this question, at once and without the M4 (the panel asks this alongside the answer).
  if (b?.quick === true) {
    if (!rateOk(req, "site-chat-quick", 40, 10 * 60e3)) return NextResponse.json({ ok: true });
    const { block, go } = await answerVisitor(turns, { path, section, siteLang, country }, true);
    return NextResponse.json({ ok: true, block, go });
  }

  if (!rateOk(req, "site-chat", 25, 10 * 60e3)) return NextResponse.json({ ok: false, error: "limit" }, { status: 429 });

  // A first question many people ask (the suggestion buttons) is answered once, then kept 30 minutes.
  const key = turns.filter((t) => t.from === "user").length === 1 && last.length < 120 ? `${lang}|${country}|${path}|${section}|${last.toLowerCase()}` : "";
  const hit = key ? seen.get(key) : undefined;
  if (hit && Date.now() - hit.at < 30 * 60e3) return NextResponse.json({ ok: true, ...hit.body });

  if (busy >= MAX_BUSY) return NextResponse.json({ ok: true, reply: slowReply(lang), slow: true });
  busy++;
  try {
    const { reply, go, block, by } = await answerVisitor(turns, { path, section, siteLang, country });
    if (key && by === "m4") {
      if (seen.size > 300) seen.clear();
      seen.set(key, { at: Date.now(), body: { reply, go, block } });
    }
    return NextResponse.json({ ok: true, reply, go, block, lang, ...(by === "slow" ? { slow: true } : by === "known" ? { known: true } : {}) });
  } catch (e) {
    console.error("[site-chat]", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: true, reply: slowReply(lang), slow: true });
  } finally {
    busy--;
  }
}
