/* POST /api/exam-register { name, telegram?, email?, exam?, lang?, website? }
 *
 * The pop-up on /claude-exam: at least a Telegram or an email. What happens with it: lib/exam-registration.ts.
 * Reply: { ok, no, notified }. `notified` = the team got it by Telegram or email; if false the page asks the visitor
 * to write to Texlink directly. */
import { NextResponse } from "next/server";
import type { Collection } from "mongodb";
import { CLAUDE_EXAMS } from "@/lib/claude-exams";
import { confirmToPerson, EXAM_REGS, notifyTeam, type ExamReg } from "@/lib/exam-registration";
import { nextNo, rateOk } from "@/lib/join-server";
import { getDb } from "@/lib/mongo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });

/** "@name", "t.me/name" or a phone number → "name" or "+855…"; null = neither. A local 0… number is Cambodian. */
function readTelegram(raw: string): string | null {
  const v = raw.replace(/^(https?:\/\/)?(t|telegram)\.me\//i, "").replace(/^@/, "").replace(/\/$/, "");
  if (!v) return "";
  if (/^[+\d][\d\s\-().]*$/.test(v)) {
    const d = v.replace(/\D/g, "");
    const full = v.startsWith("+") ? d : d.startsWith("00") ? d.slice(2) : d.startsWith("0") ? `855${d.slice(1)}` : d;
    return /^\d{8,15}$/.test(full) ? `+${full}` : null;
  }
  return /^[A-Za-z][A-Za-z0-9_]{3,31}$/.test(v) ? v : null;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return bad("bad request");
  /* Honeypot: real people never fill a field they cannot see. */
  if (clean(body.website, 80)) return NextResponse.json({ ok: true, no: "", notified: true });

  const name = clean(body.name, 80);
  const email = clean(body.email, 160).toLowerCase();
  const telegram = readTelegram(clean(body.telegram, 80));
  const exam = CLAUDE_EXAMS.find((e) => e === body.exam) || "";
  const lang = /^[a-z]{2}$/.test(String(body.lang)) ? String(body.lang) : "";
  if (name.length < 2) return bad("name");
  if (telegram === null) return bad("telegram");
  if (email && !/^[^@\s<>"]+@[^@\s<>"]+\.[^@\s<>"]+$/.test(email)) return bad("email");
  if (!telegram && !email) return bad("contact");
  if (!rateOk(request, "exam-register", 5, 3600e3)) return bad("too many", 429);

  /* A store outage must not swallow a registration: the team is still told. */
  let regs: Collection | null = null;
  let no = `EX-${Date.now().toString(36).toUpperCase()}`;
  try {
    const db = await getDb();
    const col = db.collection(EXAM_REGS);
    /* The same person pressing twice, or a reload, is one registration. */
    const again = await col.findOne({ name, telegram, email, exam, createdAt: { $gte: new Date(Date.now() - 10 * 60e3) } });
    if (again) return NextResponse.json({ ok: true, no: again.no, notified: !!again.notified });
    no = await nextNo(db, EXAM_REGS, "EX");
    await col.insertOne({ no, name, telegram, email, exam, lang, status: "new", notified: false, createdAt: new Date() });
    regs = col as unknown as Collection;
  } catch (error) {
    console.error("[exam-register] store unavailable:", error instanceof Error ? error.message : error);
  }

  const reg: ExamReg = { no, name, telegram, email, exam, lang };
  const team = await notifyTeam(reg);
  const notified = team.telegram.delivered || "sentAt" in team.email;
  await regs?.updateOne({ no }, { $set: { notified, notifyTelegram: team.telegram, notifyEmail: team.email } }).catch(() => undefined);
  /* Nothing kept it and nothing sent it: a real failure, say so. */
  if (!notified && !regs) return bad("Could not send just now. Please try again.", 503);
  void confirmToPerson(reg, regs).catch(() => undefined);
  return NextResponse.json({ ok: true, no, notified });
}
