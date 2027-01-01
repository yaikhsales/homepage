/* /claude-exam/training/ai-check — our practice after "Capabilities & limitations", for an accepted student. */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { acceptedStudent, studyLangOf } from "@/lib/exam-students";
import CheckClient from "./check-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Warm-up: Is the AI right?", robots: { index: false } };

export default async function AiCheckPage() {
  const s = await acceptedStudent(cookies());
  if (!s) redirect("/claude-exam/login");
  return <CheckClient no={s.no} lang={studyLangOf(s)} next="/claude-exam/training/complaints" />;
}
