/* One lesson of ours with everything its page needs: for the address /claude-exam/training/<lesson> and for the stage of "My studies". */
import { isBlock, PLAN_COURSES, WEEKS } from "@/lib/exam-plan";
import { KM_NAMES } from "@/lib/exam-plan-km";
import { OURS, type Pair } from "@/lib/exam-training";
import { CHECKS, type CheckLesson } from "./check-lesson";
import { DILIGENCE } from "./diligence-lesson";
import { KEY_LESSON, type KeyLesson } from "./key-lesson";
import { LESSONS, type Lesson } from "./lessons";
import { OUR_LESSONS, QUIZZES, type FinalQuiz, type Quiz } from "./our-lessons";
import { PROMPTS, type PromptLesson } from "./prompts-lesson";
import { REQUEST_LESSON, type RequestLesson } from "./request-lesson";
import { WORDS } from "./words";

export type LessonView = {
  tick: string; title: Pair; topic: Pair; about?: Pair; note?: Pair[]; video?: Pair; lesson: Lesson; portal?: string;
  /** Questions and answers in place of the reading, with an own prompt at the end. */ cases?: PromptLesson;
  /** The same form: the student finds the mistakes in the answers of AI. */ checks?: CheckLesson;
  /** A pretend API key, step by step. */ key?: KeyLesson;
  /** The first request in a pretend editor. */ request?: RequestLesson;
  quiz?: Quiz[]; final?: FinalQuiz; next?: { href: string; title: Pair };
};

/** `slug` = one of our four own lessons (by name), or our version of a lesson on Anthropic's portal (by the portal's number). */
export function viewOf(slug: string): LessonView | null {
  const at = OURS.findIndex((l) => l.slug === slug), own = OURS[at], next = OURS[at + 1];
  if (own) return { tick: own.key, title: own.title, topic: own.topic, lesson: LESSONS[slug], next: next && { href: `/claude-exam/training/${next.slug}`, title: next.title } };
  const all = WEEKS.flat(2).filter(isBlock).flatMap((b) => b.lessons.map((l) => ({ ...l, course: PLAN_COURSES[b.course].name })));
  const i = all.findIndex((x) => x.id === slug), l = all[i], after = all[i + 1];
  if (!l || !Object.hasOwn(OUR_LESSONS, slug)) return null;
  const { course } = l, ours = OUR_LESSONS[slug];
  return { tick: l.key, title: [l.name, KM_NAMES[l.name] || l.name], topic: [course, course], about: ours.about, note: ours.note, video: ours.video, lesson: ours, cases: slug === "291895" ? PROMPTS : undefined, checks: slug === "291898" ? CHECKS : slug === "291904" ? DILIGENCE : undefined, key: slug === "296766" ? KEY_LESSON : undefined, request: slug === "287725" ? REQUEST_LESSON : undefined, portal: l.own ? undefined : l.href, quiz: QUIZZES[slug], final: ours.finalQuiz,
    // A next lesson without our version is shown in "My studies", where its link to Anthropic is.
    next: after && { href: after.practice ? `/claude-exam/training/${after.practice.slug}` : after.own || Object.hasOwn(OUR_LESSONS, after.id) ? `/claude-exam/training/${after.id}` : `/claude-exam/training#${after.id}`, title: WORDS.next } };
}
