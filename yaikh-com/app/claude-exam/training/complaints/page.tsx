/* /claude-exam/training/complaints — our practice after "Capabilities & limitations", for an accepted student. */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { acceptedStudent, studyLangOf } from "@/lib/exam-students";
import ComplaintsClient from "./complaints-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Practice 2: Customers complain!", robots: { index: false } };

export default async function ComplaintsPage() {
  const s = await acceptedStudent(cookies());
  if (!s) redirect("/claude-exam/login");
  return <ComplaintsClient no={s.no} lang={studyLangOf(s)} next="/claude-exam/training/291883" />;
}
