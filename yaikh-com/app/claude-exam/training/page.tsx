/* /claude-exam/training — the study plan: where "Student login" lands an accepted student (Gamini, 2026-12-31).
 * Anyone else goes to /claude-exam/login. */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { acceptedStudent, studyLangOf } from "@/lib/exam-students";
import { percent, type MockSet } from "@/lib/exam-training";
import { OUR_LESSONS, QUIZZES } from "./our-lessons";
import StudioClient from "./studio/studio-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Claude Certified Architect – Foundations · Exam study plan", robots: { index: false } };

export default async function TrainingPage() {
  const s = await acceptedStudent(cookies());
  if (!s) redirect("/claude-exam/login");
  const best = (set: MockSet) => Math.max(-1, ...(s.mocks || []).filter((m) => m.set === set).map(percent));
  return (
    <StudioClient no={String(s.no)}
      name={s.name || ""} email={s.partnerEmail || ""} start={s.training || []} plan={s.study} lang={studyLangOf(s)}
      best={{ 1: best(1), 2: best(2) }} ours={[...Object.keys(OUR_LESSONS), "coffee-shop", "ai-check", "complaints", "car-wash", "build-app"]} quizzes={QUIZZES}
      today={new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10) /* Phnom Penh */}
    />
  );
}
