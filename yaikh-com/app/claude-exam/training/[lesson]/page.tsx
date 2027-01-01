/* /claude-exam/training/<lesson> — for an accepted student: one of our own lessons on a page of its own. "My studies" shows the same lesson on its stage. */
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { acceptedStudent, studyLangOf } from "@/lib/exam-students";
import { viewOf } from "../lesson-view";
import LessonClient from "./lesson-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Claude certification lesson", robots: { index: false } };

export default async function LessonPage({ params }: { params: { lesson: string } }) {
  const view = viewOf(params.lesson);
  if (!view) notFound();
  const s = await acceptedStudent(cookies());
  if (!s) redirect("/claude-exam/login");
  if (view.simulator) redirect(`/claude-exam/training#${params.lesson}`);
  return <LessonClient view={view} no={String(s.no)} start={s.training || []} lang={studyLangOf(s)} />;
}
