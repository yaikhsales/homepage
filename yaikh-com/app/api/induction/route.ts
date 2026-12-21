/* /api/induction — YHR Onboarding form ("Master Personnel Induction").
 *
 *   GET                       → { items } list (status, name, position, missing count)
 *   GET ?no=IND-…             → one record
 *   GET ?candidate=CAN-…      → that candidate's record, or a NEW prefilled one (not saved)
 *                               built from JOIN (profile + short form + photo)
 *   POST { no?, candidate_no?, data }               → save draft (creates IND no)
 *   POST { no, action: "complete" }                 → checks required fields, then creates /
 *        updates the workforce_master record (EMP no), a benefit_profiles snapshot, puts
 *        the person on the chosen shift and skills, and moves the candidate to "hired".
 *   POST { candidate_no, action: "quick_hire" }     → Recruitment "Confirm": build from JOIN + demo defaults, then complete
 *   DELETE ?no=IND-…          → discard a draft
 *
 * Demo site (TEST FACTORY CO LTD): open like the other YHR demo APIs.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { nextNo } from "@/lib/join-server";
import { INDUCTIONS, clean, contractOf, missing, natCode, skillGradeOf } from "@/lib/induction";
import { CONTRACTS, DEFAULT_MONTHS, addMonths, classOf, deptOf } from "@/lib/contracts";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const IND = /^IND-\d{4}-\d{3,5}$/;
const CAN = /^CAN-\d{4}-\d{3,5}$/;
const err = (e: unknown) => NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });

type Doc = { no?: string; candidate_no?: string | null; employee_no?: string | null; status?: string; demo?: boolean; data?: Record<string, unknown>; documents?: Record<string, unknown> };

const view = (d: Doc) => ({ ...d, _id: undefined, missing: missing(d.data || {}) });

async function prefill(candidateNo: string) {
  const db = await getDb();
  const c = await db.collection("candidates").findOne({ no: candidateNo });
  if (!c) return null;
  const f = (c.form || {}) as Record<string, unknown>;
  const title = c.position ? await db.collection("job_titles").findOne({ en: c.position }) : null;
  const sexMap: Record<string, string> = { M: "M", F: "F", Male: "M", Female: "F" };
  const data: Record<string, unknown> = {
    photo_id: c.photo_id || null,
    name_en: c.name_en || f.name_en || "",
    name_kh: c.name_kh || f.name_kh || "",
    sex: sexMap[String(c.sex || f.sex || "")] || "",
    dob: c.dob || f.dob || "",
    nationality: c.nationality || f.nationality || "Cambodian",
    phone: c.phone || "",
    email: c.email || "",
    telegram: c.telegram || "",
    id_card: f.id_card || "",
    pob: { province: f.place_of_birth || "", district: "", commune: "", village: "" },
    present: { province: "", district: "", commune: "", village: "", line: f.address || "" },
    perm_same: true,
    emergency: { name: f.alt_name || "", relation: f.alt_relation || "", tel: f.alt_phone || "", address: f.alt_address || "" },
    position: c.position || "",
    department: title?.dept || "",
    start_date: new Date().toISOString().slice(0, 10),
    role: "officer",
    calendar: "mon_sat",
    nssf_status: "eligible",
    payroll_status: "included",
    seniority_allow: "eligible",
    leave_policy: "standard",
    contract_type: "probation",
    severance: "eligible",
    seniority_pay: "eligible",
    leave_payout: "eligible",
    tax_by: "employee",
    emp_status: "Filling Forms",
  };
  return { no: null, candidate_no: candidateNo, status: "new", demo: !!c.demo, data, documents: {}, candidate: { no: c.no, stage: c.stage, job_posting_no: c.job_posting_no } };
}

export async function GET(req: Request) {
  try {
    const sp = new URL(req.url).searchParams;
    const db = await getDb();
    const col = db.collection<Doc>(INDUCTIONS);
    const no = sp.get("no");
    if (no) {
      const d = IND.test(no) ? await col.findOne({ no }) : null;
      return d ? NextResponse.json({ ok: true, item: view(d) }) : bad("Not found.", 404);
    }
    const cand = sp.get("candidate");
    if (cand) {
      if (!CAN.test(cand)) return bad("Bad candidate number.");
      const d = await col.findOne({ candidate_no: cand });
      if (d) return NextResponse.json({ ok: true, item: view(d) });
      const p = await prefill(cand);
      return p ? NextResponse.json({ ok: true, item: { ...p, missing: missing(p.data) } }) : bad("Candidate not found.", 404);
    }
    const docs = await col.find({ imported: { $ne: true } }).sort({ updatedAt: -1 }).limit(300).toArray(); // imported = old-system profiles (Wrap sheet), not onboarding
    const items = docs.map((d) => ({
      no: d.no, candidate_no: d.candidate_no || null, employee_no: d.employee_no || null, status: d.status, demo: !!d.demo,
      name_en: d.data?.name_en || "", name_kh: d.data?.name_kh || "", position: d.data?.position || "", department: d.data?.department || "",
      phone: d.data?.phone || "", photo_id: d.data?.photo_id || null, start_date: d.data?.start_date || "", last_tab: d.data?.last_tab || null,
      missing: missing(d.data || {}).length, docs: Object.keys(d.documents || {}).length,
      updatedAt: (d as { updatedAt?: Date }).updatedAt,
    }));
    return NextResponse.json({ ok: true, items });
  } catch (e) {
    return err(e);
  }
}

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  try {
    const db = await getDb();
    const col = db.collection<Doc>(INDUCTIONS);
    const now = new Date();

    // Recruitment → Onboarding Confirm → "Confirm": one click activates the candidate as staff.
    // Builds the induction from JOIN, fills what the short path skips (demo defaults), then
    // runs the same "complete" step as the full form.
    if (b.action === "quick_hire") {
      const cand = String(b.candidate_no || "");
      if (!CAN.test(cand)) return bad("Bad candidate number.");
      let d = await col.findOne({ candidate_no: cand });
      if (d?.status === "complete") return NextResponse.json({ ok: true, no: d.no, employee_no: d.employee_no, already: true });
      const base = d ? { data: d.data || {} } : await prefill(cand);
      if (!base) return bad("Candidate not found.", 404);
      const data: Record<string, unknown> = { ...(base.data || {}) };
      const pos = String(data.position || "");
      const prod = /sew|cut|pack|finish|press|iron|qc|quality|mechanic|warehouse|helper|operator/i.test(pos);
      const deptGuess = /sew/i.test(pos) ? "Sewing" : /cut/i.test(pos) ? "Cutting" : /pack|finish|press|iron/i.test(pos) ? "Finishing"
        : /qc|quality/i.test(pos) ? "QC" : /mechanic|mainten/i.test(pos) ? "Maintenance" : /warehouse|store/i.test(pos) ? "Warehouse"
        : /hr|admin|clerk/i.test(pos) ? "Admin" : /merch/i.test(pos) ? "Merchandising" : "Admin";
      const seed = [...cand].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
      const fill = (k: string, v: unknown) => { if (data[k] === undefined || data[k] === null || String(data[k]).trim() === "") data[k] = v; };
      fill("name_en", "New Staff");
      fill("sex", "F");
      fill("dob", "1998-01-01");
      fill("phone", `+855 12 000 ${String(1000 + (seed % 8999))}`);
      fill("id_card", `DEMO${String(100000000 + (seed % 899999999))}`); // fake, shown masked only
      fill("start_date", now.toISOString().slice(0, 10));
      fill("department", deptGuess);
      fill("position", "Operator");
      fill("contract_type", "probation");
      fill("basic_salary", prod ? 210 : 260);
      fill("role", prod ? "officer" : "officer");
      if (!data.shift_id) data.shift_id = prod ? "day" : "office";
      data.emp_status = "Filling Forms";
      if (d) {
        await col.updateOne({ no: d.no }, { $set: { data, updatedAt: now } });
      } else {
        const c = await db.collection("candidates").findOne({ no: cand }, { projection: { demo: 1 } });
        const no = await nextNo(db, INDUCTIONS, "IND");
        await col.insertOne({ no, candidate_no: cand, employee_no: null, status: "draft", demo: c ? !!c.demo : true, data, documents: {}, quick: true, createdAt: now, updatedAt: now } as Doc);
      }
      d = await col.findOne({ candidate_no: cand });
      b = { action: "complete", no: d?.no };
    }

    if (b.action === "complete") {
      const no = String(b.no || "");
      const d = IND.test(no) ? await col.findOne({ no }) : null;
      if (!d) return bad("Save the form first.", 404);
      const data = d.data || {};
      const miss = missing(data);
      if (miss.length) return NextResponse.json({ ok: false, error: "Some required fields are empty.", missing: miss }, { status: 400 });

      const wf = db.collection("workforce_master");
      let empNo = d.employee_no || null;
      const person = {
        name_kh: String(data.name_kh || data.name_en),
        name_en: String(data.name_en),
        sex: String(data.sex),
        dob: data.dob || null,
        hire_date: String(data.start_date),
        line: data.section || null,
        section: String(data.department),
        skill_grade: skillGradeOf(data.role),
        status: "active",
        nationality: natCode(data.nationality),
        nssf_no: data.nssf_no || null,
        contract_type: contractOf(data.contract_type),
        position: data.position || null,
        role: data.role || null,
        phone: data.phone || null,
        email: data.email || null,
        photo_id: data.photo_id || null,
        induction_no: no,
        demo: !!d.demo,
        updatedAt: now,
      };
      if (empNo) {
        await wf.updateOne({ no: empNo }, { $set: person });
      } else {
        const year = now.getFullYear();
        const last = await wf.find({ no: { $regex: `^EMP-${year}-` } }).sort({ no: -1 }).limit(1).toArray();
        const n = Number(String(last[0]?.no || "").match(/(\d+)$/)?.[1] || 0) + 1;
        empNo = `EMP-${year}-${String(n).padStart(4, "0")}`;
        await wf.insertOne({ no: empNo, ...person, createdAt: now });
      }

      const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
      const allow = (data.allow || {}) as Record<string, unknown>;
      const bp = db.collection("benefit_profiles");
      await bp.updateMany({ employee_no: empNo, effective_to: null }, { $set: { effective_to: String(data.start_date), updatedAt: now } });
      const bpNo = await nextNo(db, "benefit_profiles", "BP");
      await bp.insertOne({
        no: bpNo, employee_no: empNo,
        base_salary_usd: num(data.basic_salary),
        attendance_bonus_usd: num(allow.attendance),
        seniority_usd: 0,
        transport_usd: num(allow.transport_housing),
        meal_usd: allow.meal_mode === "food" ? 0 : num(allow.meal),
        rice_allowance_usd: 0,
        effective_from: String(data.start_date), effective_to: null,
        induction_no: no, demo: !!d.demo, createdAt: now, updatedAt: now,
      });

      // Shift (one per person — move off any other) and skills.
      if (data.shift_id) {
        await db.collection("hr_shifts").updateMany({ people: empNo }, { $pull: { people: empNo } } as never);
        await db.collection("hr_shifts").updateOne({ id: String(data.shift_id) }, { $addToSet: { people: empNo }, $set: { updatedAt: now } } as never);
      }
      const skills = Array.isArray(data.skills) ? data.skills.map(String).slice(0, 30) : [];
      if (skills.length) await db.collection("hr_skills").updateMany({ key: { $in: skills } }, { $addToSet: { people: empNo }, $set: { updatedAt: now } } as never);

      // Contract Management: the contract issued at onboarding.
      {
        const cls = classOf(data.role, data.department);
        const type = ["probation", "fdc", "udc", "internship"].includes(String(data.contract_type)) ? String(data.contract_type) : "probation";
        const start = String(data.c_start || data.start_date);
        const end = type === "udc" ? null : String(data.c_end || "") || addMonths(start, Number(data.duration_months) || DEFAULT_MONTHS[cls]);
        await db.collection(CONTRACTS).updateOne(
          { employee_no: empNo },
          {
            $set: {
              employee_no: empNo, name_en: String(data.name_en), name_kh: String(data.name_kh || ""), department: deptOf(data.department),
              line: data.section || null, role: data.role || null, cls, position: data.position || null, type, start, end,
              last_action: "issued", last_action_at: now, renewal: null, sign_state: "draft", demo: !!d.demo,
            },
            $push: { history: { action: "issued", type, start, end, at: now, by: "HR", note: `Onboarding ${no}` } } as never,
          },
          { upsert: true },
        );
      }

      if (d.candidate_no) {
        await db.collection("candidates").updateOne(
          { no: d.candidate_no },
          { $set: { stage: "hired", employee_no: empNo, updatedAt: now }, $push: { history: { stage: "hired", at: now, note: `Onboarding complete (${no}) → ${empNo}`, by: null } } } as never,
        );
      }
      await col.updateOne({ no }, { $set: { status: "complete", employee_no: empNo, "data.emp_status": "Active Staff", completedAt: now, updatedAt: now } });
      return NextResponse.json({ ok: true, no, employee_no: empNo });
    }

    // Save draft
    const data = clean(b.data) as Record<string, unknown> | null;
    if (!data || typeof data !== "object") return bad("Nothing to save.");
    let no = String(b.no || "");
    if (no) {
      if (!IND.test(no)) return bad("Bad number.");
      const r = await col.updateOne({ no }, { $set: { data, updatedAt: now } });
      if (!r.matchedCount) return bad("Not found.", 404);
    } else {
      const cand = b.candidate_no ? String(b.candidate_no) : null;
      if (cand && !CAN.test(cand)) return bad("Bad candidate number.");
      if (cand) {
        const ex = await col.findOne({ candidate_no: cand });
        if (ex) {
          await col.updateOne({ no: ex.no }, { $set: { data, updatedAt: now } });
          return NextResponse.json({ ok: true, item: view({ ...ex, data }) });
        }
      }
      const c = cand ? await db.collection("candidates").findOne({ no: cand }, { projection: { demo: 1 } }) : null;
      no = await nextNo(db, INDUCTIONS, "IND");
      await col.insertOne({ no, candidate_no: cand, employee_no: null, status: "draft", demo: c ? !!c.demo : true, data, documents: {}, createdAt: now, updatedAt: now } as Doc);
    }
    const d = await col.findOne({ no });
    return NextResponse.json({ ok: true, item: d ? view(d) : null });
  } catch (e) {
    return err(e);
  }
}

export async function DELETE(req: Request) {
  const no = new URL(req.url).searchParams.get("no") || "";
  if (!IND.test(no)) return bad("Bad number.");
  try {
    const r = await (await getDb()).collection<Doc>(INDUCTIONS).deleteOne({ no, status: "draft" });
    return NextResponse.json({ ok: r.deletedCount === 1 });
  } catch (e) {
    return err(e);
  }
}
