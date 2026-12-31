import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { COOKIE_NAME } from "@/lib/auth";
import { setStaffCookie, signOut } from "@/lib/exam-staff";

export const runtime = "nodejs";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set({
    name: COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  // Leaving the calendar also closes the student list on this computer.
  await signOut(cookies()).catch(() => undefined);
  setStaffCookie(res, "");
  return res;
}
