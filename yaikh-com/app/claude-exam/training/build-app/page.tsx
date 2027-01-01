/* /claude-exam/training/build-app — practice 4: our version of the lesson "The Description-Discernment loop", for an accepted student. */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { acceptedStudent, studyLangOf } from "@/lib/exam-students";
import BuildClient from "./build-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Practice 4: Build the night car wash app", robots: { index: false } };

export default async function BuildAppPage() {
  const s = await acceptedStudent(cookies());
  if (!s) redirect("/claude-exam/login");
  return <BuildClient no={s.no} lang={studyLangOf(s)} next="/claude-exam/training#lesson-291904" />;
}
