/* /claude-exam/training/<lesson> — one of Texlink's own four lessons, for an accepted student. */
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { LangProvider } from "../../../i18n";
import { acceptedStudent } from "@/lib/exam-students";
import { OURS } from "@/lib/exam-training";
import LessonClient from "./lesson-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Claude certification lesson", robots: { index: false } };

export default async function LessonPage({ params }: { params: { lesson: string } }) {
  const lesson = OURS.find((l) => l.slug === params.lesson);
  if (!lesson) notFound();
  const s = await acceptedStudent(cookies());
  if (!s) redirect("/claude-exam/my");
  return <LangProvider remember><LessonClient slug={lesson.slug} start={s.training || []} /></LangProvider>;
}
