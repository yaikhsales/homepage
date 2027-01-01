/* The study plan as the three towers show it: days → topics → lessons. Names are Anthropic's own (lib/exam-plan.ts). */
import { BEFORE, CLASSES, datedPlan, isBlock, LATER, PLAN_COURSES, PORTAL, WEEKS, type Block, type LessonItem, type Part, type Step, type Study } from "@/lib/exam-plan";
import { KM_NAMES } from "@/lib/exam-plan-km";
import type { MockSet, Pair } from "@/lib/exam-training";

/** lesson = ours, opens on the stage; practice = ours with towers of its own; portal = opens at Anthropic; step = something to do; mock = a mock exam;
 *  later = a course that we have no lessons for yet: a link, never counted. */
export type Kind = "lesson" | "practice" | "portal" | "step" | "mock" | "later";
export type Item = { /** Its place in the address, after "#". */ id: string; key: string; kind: Kind; name: Pair; /** Our practice is this lesson of Anthropic. */ under?: Pair; slug?: string; href?: string; about?: Pair; mock?: MockSet; at: [day: number, topic: number] };
/** `part` = the course it belongs to, with our name for it. */
type InPart = { part?: Readonly<Pair>; course?: string };
export type Topic = InPart & { title: Pair; items: Item[] };
export type StudyDay = InPart & { /** Only on the day where a part begins: `part` and `course`. */ title?: Pair; date?: string; n?: number; week?: number; topics: Topic[]; class?: Pair };

/** The certificate of a course is often taken for the exam. */
const CERTIFICATE: Pair = ["This certificate is for the course. It is not the Architect exam.", "វិញ្ញាបនបត្រនេះសម្រាប់វគ្គសិក្សា។ វាមិនមែនជាការប្រឡង Architect ទេ។"];
const both = (name: string): Pair => [name, KM_NAMES[name] || name];
const LATER_ABOUT: Pair = ["We add our lessons later. You can already look at the course at Anthropic. It does not count in your progress.", "យើងនឹងបន្ថែមមេរៀនរបស់យើងនៅពេលក្រោយ។ អ្នកអាចចូលមើលវគ្គសិក្សានេះនៅលើគេហទំព័រ Anthropic បានជាមុន។ វាមិនត្រូវបានរាប់បញ្ចូលក្នុងវឌ្ឍនភាពរបស់អ្នកទេ។"];
const LAST_PART: Pair = ["Exam preparation", "ការត្រៀមប្រឡង"];
const OWN_LESSONS: Pair = ["Texlink lessons", "មេរៀនរបស់ Texlink"], OWN_WORK: Pair = ["Your own work", "ការងារផ្ទាល់ខ្លួនរបស់អ្នក"];

function topics(parts: Part[], day: number, ours: string[]): Topic[] {
  const out: Topic[] = [];
  const lesson = (l: LessonItem): Item => {
    const at: [number, number] = [day, out.length], p = l.practice && ours.includes(l.practice.slug) ? l.practice : undefined;
    if (p) return { id: l.id, key: l.key, kind: "practice", slug: p.slug, name: both(p.name), under: both(l.name), href: l.href, at };
    if (l.reading) return { id: l.id, key: l.key, kind: "lesson", slug: l.id, name: both(l.name), at };
    if (l.own) return { id: l.id, key: l.key, kind: "practice", slug: l.id, name: both(l.name), at };
    return { id: l.id, key: l.key, kind: !ours.includes(l.id) ? "portal" : l.simulator ? "practice" : "lesson", slug: l.id, name: both(l.name), href: l.href, about: l.name === "Certificate of completion" ? CERTIFICATE : undefined, at };
  };
  const step = (s: Step): Item => {
    const slug = s.href?.match(/^\/claude-exam\/training\/([\w-]+)$/)?.[1];
    return { id: slug || s.key, key: s.key, kind: slug ? "lesson" : s.mock ? "mock" : "step", slug, name: s.text, about: s.about, href: s.href, mock: s.mock, at: [day, out.length] };
  };
  parts.filter(isBlock).forEach((b: Block) => out.push({ title: both(b.section), part: PLAN_COURSES[b.course].part, course: PLAN_COURSES[b.course].name, items: b.lessons.map(lesson) }));
  const own = parts.filter((p): p is Step => !isBlock(p)), made = own.filter((s) => s.href?.includes("/training/")), rest = own.filter((s) => !made.includes(s));
  if (made.length) out.push({ title: OWN_LESSONS, items: made.map(step) });
  if (rest.length) out.push({ title: OWN_WORK, items: rest.map(step) });
  return out;
}

export function studyDays(study: Study | undefined, ours: string[]): StudyDay[] {
  const short = study?.plan === "short", before: [Pair, Block[]][] = short ? [[both(PLAN_COURSES.f.name), BEFORE.f], [both(PLAN_COURSES.a.name), BEFORE.a]] : [];
  const days: { date: string; day: Part[] }[] = study ? datedPlan(study) : WEEKS.flat().map((day) => ({ date: "", day }));
  const list: StudyDay[] = [
    ...before.map(([title, parts], i) => ({ title, topics: topics(parts, i, ours) })),
    ...days.map(({ date, day }, i): StudyDay => ({ n: i + 1, date: date || undefined, week: !short && i % 5 === 0 ? i / 5 + 1 : undefined, topics: topics(day, before.length + i, ours), class: !short && i % 5 === 4 ? CLASSES[(i - 4) / 5] : undefined })),
  ];
  // Where a part begins, the first tower says so.
  let now = "";
  for (const d of list) { const { part = LAST_PART, course } = d.topics[0]; if (part[0] !== now) { now = part[0]; d.part = part; d.course = course; } }
  const later = (extra?: true) => LATER.filter((c) => c.extra === extra).map((c): Item => ({ id: c.slug, key: c.slug, kind: "later", name: [c.name, c.name], about: LATER_ABOUT, href: PORTAL + c.slug, at: [list.length, extra ? 0 : 1] }));
  return [...list, { title: ["Later", "ពេលក្រោយ"], topics: [{ title: ["Extra", "បន្ថែម"], items: later(true) }, { title: ["Google and Amazon", "Google និង Amazon"], items: later() }] }];
}
export const itemsOf = (d: StudyDay) => d.topics.flatMap((x) => x.items);
/** Without the courses that come later. */
export const counted = (list: Item[]) => list.filter((x) => x.kind !== "later");
