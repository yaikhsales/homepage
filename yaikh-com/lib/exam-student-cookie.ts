import "server-only";
import type { NextResponse } from "next/server";
import { STUDENT_COOKIE } from "@/lib/exam-students";

export function setStudentCookie(res: NextResponse, token: string) {
  res.cookies.set({ name: STUDENT_COOKIE, value: token, httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", ...(token ? {} : { maxAge: 0 }) });
}
