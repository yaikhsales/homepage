/* /claude-exam/my — "Your steps" of a signed-in student, from enrolment to the internship. No personal details here
 * (Gamini, 2026-12-31). Anyone else goes to /claude-exam/login. */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { acceptedStudent, ownView } from "@/lib/exam-students";
import { LangProvider } from "../../i18n";
import MyClient from "./my-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "My Claude certification", robots: { index: false } };

export default async function MyPage() {
  const s = await acceptedStudent(cookies());
  if (!s) redirect("/claude-exam/login");
  return <LangProvider remember><MyClient me={ownView(s)} /></LangProvider>;
}
