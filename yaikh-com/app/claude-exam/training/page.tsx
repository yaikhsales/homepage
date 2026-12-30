/* /claude-exam/training — the training list of an accepted student. Anyone else goes to their own page first. */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LangProvider } from "../../i18n";
import { acceptedStudent } from "@/lib/exam-students";
import TrainingClient from "./training-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Claude certification training", robots: { index: false } };

export default async function TrainingPage() {
  const s = await acceptedStudent(cookies());
  if (!s) redirect("/claude-exam/my");
  return <LangProvider remember><TrainingClient start={s.training || []} /></LangProvider>;
}
