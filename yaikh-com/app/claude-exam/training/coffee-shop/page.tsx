/* /claude-exam/training/coffee-shop — our own practice after "The 4D Framework", for an accepted student. */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { acceptedStudent, studyLangOf } from "@/lib/exam-students";
import PracticeClient from "./practice-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Practice: an app for a coffee shop", robots: { index: false } };

export default async function CoffeeShopPage() {
  const s = await acceptedStudent(cookies());
  if (!s) redirect("/claude-exam/login");
  return <PracticeClient no={s.no} lang={studyLangOf(s)} next="/claude-exam/training#lesson-291879" />;
}
