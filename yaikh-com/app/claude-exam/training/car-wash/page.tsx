/* /claude-exam/training/car-wash — our practice after the lessons about Delegation, for an accepted student. */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { acceptedStudent, studyLangOf } from "@/lib/exam-students";
import CarWashClient from "./car-wash-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Practice 3: The night car wash", robots: { index: false } };

export default async function CarWashPage() {
  const s = await acceptedStudent(cookies());
  if (!s) redirect("/claude-exam/login");
  return <CarWashClient no={s.no} lang={studyLangOf(s)} next="/claude-exam/training/291891" />;
}
