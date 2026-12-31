/* /claude-exam/training/<lesson> — for an accepted student: one of our four own lessons (by name), or our version of a
 * lesson on Anthropic's portal (by the portal's lesson number). */
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { KM_NAMES } from "@/lib/exam-plan-km";
import { isBlock, PLAN_COURSES, WEEKS } from "@/lib/exam-plan";
import { acceptedStudent, studyLangOf } from "@/lib/exam-students";
import { OURS } from "@/lib/exam-training";
import { LESSONS } from "../lessons";
import { OUR_LESSONS, QUIZZES } from "../our-lessons";
import { WORDS } from "../words";
import LessonClient, { type LessonView } from "./lesson-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Claude certification lesson", robots: { index: false } };

function find(slug: string): LessonView | null {
  const at = OURS.findIndex((l) => l.slug === slug), own = OURS[at], next = OURS[at + 1];
  if (own) return { tick: own.key, title: own.title, topic: own.topic, lesson: LESSONS[slug], next: next && { href: `/claude-exam/training/${next.slug}`, title: next.title } };
  const all = WEEKS.flat(2).filter(isBlock).flatMap((b) => b.lessons.map((l) => ({ ...l, course: PLAN_COURSES[b.course].name })));
  const i = all.findIndex((x) => x.id === slug), l = all[i], after = all[i + 1];
  if (!l || !Object.hasOwn(OUR_LESSONS, slug)) return null;
  const { course } = l;
  return { tick: l.key, title: [l.name, KM_NAMES[l.name] || l.name], topic: [course, course], about: OUR_LESSONS[slug].about, note: OUR_LESSONS[slug].note, video: OUR_LESSONS[slug].video, lesson: OUR_LESSONS[slug], portal: l.href, quiz: QUIZZES[slug],
    // A next lesson without our version is shown in the plan, where its link to Anthropic is.
    next: after && { href: after.own || Object.hasOwn(OUR_LESSONS, after.id) ? `/claude-exam/training/${after.id}` : `/claude-exam/training#lesson-${after.id}`, title: WORDS.next } };
}

export default async function LessonPage({ params }: { params: { lesson: string } }) {
  const view = find(params.lesson);
  if (!view) notFound();
  const s = await acceptedStudent(cookies());
  if (!s) redirect("/claude-exam/login");
  return <LessonClient view={view} start={s.training || []} lang={studyLangOf(s)} />;
}
