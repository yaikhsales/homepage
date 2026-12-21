/* /api/workforce-master
 *
 *   GET  ?status=active|leave|resigned&line=line-1&skill_grade=operator
 *
 *   POST { name_kh, name_en?, sex, dob, hire_date, line?, section?, skill_grade,
 *          status?, nationality?, nssf_no?, contract_type? }
 *        → creates a workforce master record, auto-generates EMP-YYYY-NNNN number
 *
 * FWCMS = Foreign Workforce Centralized Management System — for Cambodia
 * garment context we use it as the workforce master: every active worker has
 * one record, status follows their lifecycle (active → leave → resigned).
 *
 * skill_grade: helper | operator | line_leader | supervisor | manager
 * contract_type: probation (1 month) | fixed (2 years) | undefined (open-ended)
 *
 * Records live in Mongo collection `workforce_master`. Owned by HR PA.
 */

import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const COLLECTION = "workforce_master";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const line = searchParams.get("line");
    const skill_grade = searchParams.get("skill_grade");

    const db = await getDb();
    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;
    if (line) filter.line = line;
    if (skill_grade) filter.skill_grade = skill_grade;

    const docs = await db
      .collection(COLLECTION)
      .find(filter, { projection: { edit_history: 0 } })
      .sort({ hire_date: -1, no: -1 })
      .limit(500)
      .toArray();

    return NextResponse.json({ ok: true, count: docs.length, items: docs });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      name_kh, name_en, sex, dob, hire_date, line, section,
      skill_grade, status, nationality, nssf_no, contract_type,
    } = body ?? {};

    if (!name_kh || !sex || !hire_date || !skill_grade) {
      return NextResponse.json(
        { ok: false, error: "name_kh, sex, hire_date, skill_grade are required" },
        { status: 400 }
      );
    }

    const db = await getDb();
    const col = db.collection(COLLECTION);

    const year = new Date().getFullYear();
    const last = await col
      .find({ no: { $regex: `^EMP-${year}-` } })
      .sort({ no: -1 })
      .limit(1)
      .toArray();
    const lastNum = last[0]?.no?.match(/(\d+)$/)?.[1];
    const nextNum = String((lastNum ? parseInt(lastNum, 10) : 0) + 1).padStart(4, "0");
    const no = `EMP-${year}-${nextNum}`;

    const now = new Date();
    const doc = {
      no,
      name_kh,
      name_en: name_en ?? null,
      sex,
      dob: dob ?? null,
      hire_date,
      line: line ?? null,
      section: section ?? null,
      skill_grade,
      status: status ?? "active",
      nationality: nationality ?? "KH",
      nssf_no: nssf_no ?? null,
      contract_type: contract_type ?? "probation",
      createdAt: now,
      updatedAt: now,
    };

    const r = await col.insertOne(doc);
    return NextResponse.json({ ok: true, id: r.insertedId, item: doc });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}

/* PATCH { no, set: { name_en?, name_kh?, sex?, dob?, phone?, email?, position?, section?, line?, nationality?, profile? } }
 *   Employee Information → Edit → Save (demo). Only these fields; document numbers (ID card, NSSF,
 *   passport, permits…) are never stored from this path. The values being replaced are pushed to
 *   `edit_history` on the same record first, so every edit can be rolled back.
 */
const EDITABLE = ["name_en", "name_kh", "sex", "dob", "phone", "email", "position", "section", "line", "nationality"] as const;
const DOC_KEYS = new Set(["id_card", "nssf_no", "workbook_no", "medical_no", "passport_no", "visa_no", "residence_no", "work_permit_no", "police_no", "report_order_no", "_replace"]);
const plain = (v: unknown, depth = 0): unknown => {
  if (v === null || v === undefined) return null;
  if (typeof v === "string") return v.slice(0, 400);
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "boolean") return v;
  if (depth >= 3) return null;
  if (Array.isArray(v)) return v.slice(0, 30).map((x) => plain(x, depth + 1));
  if (typeof v === "object") {
    const o: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v as Record<string, unknown>).slice(0, 150)) {
      if (!/^[a-z][a-z0-9_]{0,40}$/i.test(k) || DOC_KEYS.has(k)) continue;
      o[k] = plain(x, depth + 1);
    }
    return o;
  }
  return null;
};

export async function PATCH(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const no = String(body?.no || "");
    if (!/^EMP-\d{4}-\d{3,5}$/.test(no)) return NextResponse.json({ ok: false, error: "Bad employee number." }, { status: 400 });
    const set = (body?.set || {}) as Record<string, unknown>;
    const db = await getDb();
    const col = db.collection(COLLECTION);
    const cur = await col.findOne({ no });
    if (!cur) return NextResponse.json({ ok: false, error: "Not found." }, { status: 404 });
    const upd: Record<string, unknown> = {};
    for (const k of EDITABLE) if (k in set) upd[k] = set[k] == null ? null : String(set[k]).slice(0, 200);
    if (set.profile && typeof set.profile === "object") upd.profile = plain(set.profile);
    if (!Object.keys(upd).length) return NextResponse.json({ ok: false, error: "Nothing to save." }, { status: 400 });
    const before: Record<string, unknown> = {};
    for (const k of Object.keys(upd)) before[k] = (cur as Record<string, unknown>)[k] ?? null;
    const now = new Date();
    await col.updateOne({ no }, { $set: { ...upd, updatedAt: now }, $push: { edit_history: { $each: [{ at: now, before }], $slice: -20 } } } as never);
    const item = await col.findOne({ no }, { projection: { edit_history: 0 } });
    return NextResponse.json({ ok: true, item });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
