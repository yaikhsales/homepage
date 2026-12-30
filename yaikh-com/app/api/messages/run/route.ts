/* POST /api/messages/run — one round of the message queue. Only this server's own clock may call it (instrumentation.ts). */
import { NextResponse } from "next/server";
import { runOutbox } from "@/lib/outbox";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const key = process.env.YAI_RUN_KEY;
  if (!key || request.headers.get("x-run-key") !== key) return NextResponse.json({ ok: false }, { status: 404 });
  try {
    return NextResponse.json({ ok: true, ...(await runOutbox()) });
  } catch (e) {
    console.error("[messages]", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
