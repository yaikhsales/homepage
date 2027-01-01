/* The study plan of the Claude Certified Architect, Foundations exam: what a student does on which day.
 *
 * The courses are the four Anthropic lists for this exam and hosts on its partner portal. Course, section and lesson names are
 * Anthropic's own, in the portal's order, with the portal's lesson number after the "=" (Gamini, 2026-12-31). We keep names
 * and links only, never Anthropic's text. Left out, because the exam does not ask for them: Response streaming, RAG and
 * Agentic Search, Image support, PDF support, Citations, more Prompt caching, Code execution, the Final Assessment.
 * 6 weeks of 5 days, 2 hours a day, is our own estimate. Khmer names: lib/exam-plan-km.ts. */
import { OURS, PROJECTS, type MockSet, type Pair } from "./exam-training";

export const PORTAL = "https://anthropic-partners.skilljar.com/";
/** `part` = how we call it in "My studies" (Gamini, 2027-01-01: the parts follow Anthropic's list of courses for the exam). */
export const PLAN_COURSES = {
  f: { name: "AI Fluency: Framework & Foundations", slug: "ai-fluency-framework-foundations", part: ["Part 1", "ផ្នែកទី ១"] },
  o: { name: "Claude 101", slug: "claude-101", part: ["Extra", "បន្ថែម"] },
  a: { name: "Building with the Claude API", slug: "claude-with-the-anthropic-api", part: ["Part 2", "ផ្នែកទី ២"] },
  c: { name: "Claude Code in Action", slug: "claude-code-in-action", part: ["Part 3", "ផ្នែកទី ៣"] },
} as const;
/** The other courses on Anthropic's list for the exam. Google and Amazon come last (Gamini, 2027-01-01). Only links: no ticks, and not in the progress. */
export const LATER: { name: string; slug: string; extra?: true }[] = [
  { name: "Introduction to Model Context Protocol", slug: "introduction-to-model-context-protocol", extra: true },
  { name: "Claude on Google Cloud", slug: "claude-with-google-vertex" }, { name: "Claude with Amazon Bedrock", slug: "claude-in-amazon-bedrock" },
];
export type CourseKey = keyof typeof PLAN_COURSES;
/** `own` = made by us, not a lesson of Anthropic's course. */
export type LessonItem = { id: string; name: string; key: string; href: string; own?: boolean; /** Ours, but a lesson to read and not a practice with a page of its own. */ reading?: true; /** Our version is on the simulator: four towers on the whole stage, like a practice. */ simulator?: true; /** Our practice that is this lesson. */ practice?: { slug: string; name: string } };
export type Block = { course: CourseKey; section: string; lessons: LessonItem[] };
/** Something of our own to do. With `mock` the finished mock exam ticks it, not the student. */
export type Step = { key: string; text: Pair; about?: Pair; href?: string; mock?: MockSet };
export type Part = Block | Step;
export type Day = Part[];
export const isBlock = (p: Part): p is Block => "lessons" in p;

/** Lessons of Anthropic that our students do on the simulator (app/claude-exam/training/simulator). */
export const SIMULATOR = ["287725", "287735", "287727", "287733"];
const B = (course: CourseKey, section: string, list: string): Block => ({
  course, section,
  lessons: list.split("|").map((x) => {
    const at = x.lastIndexOf("="), id = x.slice(at + 1);
    return { id, name: x.slice(0, at), key: `l${id}`, href: `${PORTAL}${PLAN_COURSES[course].slug}/${id}`, ...(SIMULATOR.includes(id) ? { simulator: true as const } : {}) };
  }),
});
/** Our practices, at the place where students need them. */
const practice = (...list: [slug: string, key: string, name: string][]): Block => ({ course: "f", section: "Practice", lessons: list.map(([slug, key, name]) => ({ id: slug, name, key, href: `/claude-exam/training/${slug}`, own: true })) });
const PRACTICE = practice(["coffee-shop", "l-coffee", "Practice: an app for a coffee shop"]),
  PRACTICE_2 = practice(["ai-check", "l-aicheck", "Warm-up: Is the AI right?"], ["complaints", "l-complaints", "Practice 2: Customers complain!"]);
/** Anthropic's lesson "Project planning and Delegation" asks for a project, its goal, its jobs and who does them. That is our practice 3, so both are one entry (Gamini, 2026-12-31). */
const DELEGATION = B("f", "Delegation", "A closer look at Delegation=291883|Project planning and Delegation=291886");
/** The same for the exercise about the loop: our practice 4 is the lesson. */
const LOOP = B("f", "The Description-Discernment loop", "The Description-Discernment loop=291901");
LOOP.lessons[0].practice = { slug: "build-app", name: "Practice 4: Build the night car wash app" };
DELEGATION.lessons[1].practice = { slug: "car-wash", name: "Practice 3: The night car wash" };
/** Between "Getting an API key" and "Making a request": where the Jupyter Notebook in Anthropic's video comes from (Gamini, 2027-01-01). */
const BEFORE_CODE: LessonItem = { id: "python-notebook", name: "Before the code: Python and Jupyter Notebook", key: "lpython-notebook", href: "/claude-exam/training/python-notebook", own: true, reading: true };
const ours = (key: string): Step => { const l = OURS.find((x) => x.key === key)!; return { key, text: l.title, about: l.topic, href: `/claude-exam/training/${l.slug}` }; };
const OWN_LESSONS = OURS.map((l) => ours(l.key));
const project = (key: string): Step => {
  const i = PROJECTS.findIndex((p) => p.key === key), [en, km] = PROJECTS[i].title;
  return { key, about: PROJECTS[i].text, text: [`Project ${i + 1}: ${en}`, `គម្រោងទី ${"០១២៣៤៥៦៧៨៩"[i + 1]}៖ ${km}`] };
};
const MOCK: Record<MockSet, Step> = {
  1: { key: "mock-1", mock: 1, href: "/claude-exam/mock/1", text: ["Mock exam 1", "ការប្រឡងសាកល្បងទី ១"] },
  2: { key: "mock-2", mock: 2, href: "/claude-exam/mock/2", text: ["Mock exam 2 (80% means you are ready)", "ការប្រឡងសាកល្បងទី ២ (៨០% មានន័យថាអ្នកត្រៀមរួចរាល់)"] },
};
const X = {
  finish: { key: "x-finish", text: ["Finish your projects", "បញ្ចប់គម្រោងរបស់អ្នក"] },
  mistakes: { key: "x-mistakes", text: ["Go through every mistake", "ពិនិត្យកំហុសនីមួយៗឡើងវិញ"] },
  weak: { key: "x-weak", text: ["Study your weak topics", "រៀនប្រធានបទដែលអ្នកនៅខ្សោយ"] },
  light: { key: "x-light", text: ["Light review for 30 minutes, check your ID, sleep early", "រំលឹកមេរៀនស្រាលៗ ៣០ នាទី ពិនិត្យអត្តសញ្ញាណប័ណ្ណ ហើយគេងឱ្យបានឆាប់"] },
  exam: { key: "x-exam", text: ["Exam: 60 questions, 120 minutes, 720 of 1,000 points to pass", "ការប្រឡង៖ ៦០ សំណួរ ១២០ នាទី ត្រូវការ ៧២០ ក្នុងចំណោម ១,០០០ ពិន្ទុដើម្បីជាប់"] },
} satisfies Record<string, Step>;

const toolA = "Introducing tool use=287747|Project overview=287751|Tool functions=287756",
  toolB = "Tool schemas=287753|Handling message blocks=287757|Sending tool results=287752|Multi-turn conversations with tools=287750|Implementing multiple turns=287758",
  toolC = "Using multiple tools=287749|Fine grained tool calling=313160|The text edit tool=287760|The web search tool=287755|Quiz on tool use with Claude=289122";

const feat = "Extended thinking=287773|Prompt caching=287772",
  mcpA = "Introducing MCP=287780|MCP clients=287775|Project setup=287785",
  mcpB = "Defining tools with MCP=287797|The server inspector=287781|Implementing a client=287793|Defining resources=287782|Accessing resources=287783",
  mcpC = "Defining prompts=287784|Prompts in the client=287786|MCP review=287790|Quiz on Model Context Protocol=289126";

const apps = "Anthropic apps=287787|Claude Code setup=287788|Claude Code in action=287805|Enhancements with MCP servers=287792",
  agA = "Agents and workflows=287796|Parallelization workflows=287804|Chaining workflows=287800|Routing workflows=287801",
  agB = "Agents and tools=287803|Environment inspection=287798|Workflows vs agents=287794|Quiz on Agents and Workflows=289130";

const TU = "Tool use with Claude",
  M = "Model Context Protocol",
  AP = "Anthropic apps - Claude Code and computer use",
  AG = "Agents and workflows",
  AC = "Accessing Claude with the API",
  PE = "Prompt evaluation",
  PT = "Prompt engineering techniques";
const q1 = "Quiz on accessing Claude with the API=289117",
  q2 = "Quiz on prompt evaluation=289118",
  q3 = "Quiz on prompt engineering techniques=289121";
const ccA: Day = [
    B("c", "Steer the Work", "Steering Long Sessions=486901"),
    B("c", "Configure Claude", "A CLAUDE.md That Follows=486929|Verification Skills=486930|Permission Modes=486932|Hooks=486933")];
const ccB: Day = [
    B("c", "Automate Repeat Work", "Scheduled tasks and headless=486935|GitHub Actions and Code Review=486936"),
    B("c", "Verify and Share", "Trust It: Verifying Unsupervised Runs=486938|Plugins=486939"),
    B("c", "Quiz", "Course Quiz=487234")];

const FIRST_CODE = B("a", AC, "Accessing the API=287726|Getting an API key=296766|Making a request=287725|Multi-Turn conversations=287735|Chat exercise=287727");
FIRST_CODE.lessons.splice(2, 0, BEFORE_CODE);

export const WEEKS: Day[][] = [
  [
    [B("f", "Introduction to AI Fluency", "Introduction to AI Fluency=291863"),
    B("f", "The AI Fluency Framework", "Why do we need AI Fluency?=291870|The 4D Framework=291876"),
    PRACTICE,
    B("f", "Deep Dive 1: What is Generative AI?", "Generative AI fundamentals=291879|Capabilities & limitations=291880"),
    PRACTICE_2],
    [DELEGATION,
    B("f", "Description", "A closer look at Description=291891"),
    B("f", "Deep Dive 2: Effective prompting techniques", "Effective prompting techniques=291895")],
    [B("f", "Discernment", "A closer look at Discernment=291898"),
    LOOP,
    B("f", "Diligence", "A closer look at Diligence=291904"),
    B("f", "Conclusion & certificate", "Conclusion=291908|Certificate of completion=309598|Additional activities=314863")],
    [B("o", "Meet Claude", "What is Claude?=383389|Your first conversation with Claude=383390|Getting better results=383392|How you'll work with Claude on your desktop=440908"),
    B("o", "Organizing your work and knowledge", "Introduction to projects=383393|Creating with artifacts=383394|Working with skills=383396")],
    [B("o", "Expanding Claude's reach", "Connecting your tools=383397|Enterprise search=383398|Research for deep dives=383399"),
    B("o", "Putting it all together", "Claude in action: use-cases by role=383401|Other ways to work with Claude=383402"),
    B("o", "Conclusion & certificate", "What's next?=385338|Certificate of completion=385349")]
  ],
  [
    [B("a", "Introduction", "Welcome to the course=287818"),
    B("a", "Anthropic overview", "Overview of Claude models=287722"),
    FIRST_CODE],
    [B("a", AC, "System prompts=287733|System prompts exercise=287724|Temperature=287728|Structured data=287732|Structured data exercise=287729|" + q1)],
    [B("a", PE, "Prompt evaluation=287731|A typical eval workflow=287736|Generating test datasets=287739|Running the eval=287743|Model based grading=287742|Code based grading=287737|Exercise on prompt evals=287738|" + q2)],
    [B("a", PT, "Prompt engineering=287745|Being clear and direct=287744|Being specific=287740|Structure with XML tags=287741|Providing examples=287746|Exercise on prompting=287748|" + q3)],
    [B("a", TU, toolA)]
  ],
  [
    [B("a", TU, toolB)], [B("a", TU, toolC)], [B("a", "Features of Claude", feat),
    B("a", M, mcpA)], [B("a", M, mcpB)], [B("a", M, mcpC)]
  ],
  [
    [B("a", AP, apps)], [B("a", AG, agA)], [B("a", AG, agB)], ccA, ccB],
  [
    [...OWN_LESSONS], [project("p-support")], [project("p-code")], [project("p-extract")], [X.finish]
  ],
  [
    [project("p-research")], [MOCK[1]], [X.mistakes], [MOCK[2]], [X.weak]
  ],
];

/** The last day of each week ends with an online class of one hour. */
export const CLASSES: Pair[] = [
  ["bring your questions", "សូមយកសំណួររបស់អ្នកមក"], ["bring your questions", "សូមយកសំណួររបស់អ្នកមក"], ["bring your questions", "សូមយកសំណួររបស់អ្នកមក"],
  ["bring your questions", "សូមយកសំណួររបស់អ្នកមក"], ["show your projects", "បង្ហាញគម្រោងរបស់អ្នក"], ["last questions, then book the exam", "សំណួរចុងក្រោយ បន្ទាប់មកកក់ថ្ងៃប្រឡង"],
];

/** 17 days in a row, the last one is the exam: for a student who has already finished AI Fluency and the first part of
 *  Building with the Claude API. */
const SHORT: Day[] = [
  [B("a", TU, toolC)],
  [B("a", "Features of Claude", feat),
    B("a", M, mcpA + "|" + mcpB + "|" + mcpC)],
  [B("a", AP, apps),
    B("a", AC, q1),
    B("a", PE, q2),
    B("a", PT, q3)],
  [B("a", AG, agA + "|" + agB)],
  ccA,
  ccB,
  [ours("l-agents"), ours("l-reliable")], [ours("l-team"), ours("l-prompts")], [project("p-support")], [MOCK[1]], [X.mistakes], [project("p-code")],
  [project("p-extract")], [MOCK[2]], [project("p-research"), X.weak], [X.light], [X.exam],
];

/** What the short plan takes as done: everything of its two started courses that it does not repeat. */
const shortKeys = new Set(SHORT.flat().flatMap((p) => (isBlock(p) ? p.lessons.map((l) => l.key) : [])));
const beforeShort = (course: CourseKey) => WEEKS.flat(2).filter(isBlock).filter((b) => b.course === course).reduce<Block[]>((out, b) => {
  const lessons = b.lessons.filter((l) => !shortKeys.has(l.key)), last = out[out.length - 1];
  if (last?.section === b.section) last.lessons.push(...lessons); else if (lessons.length) out.push({ ...b, lessons });
  return out;
}, []);
export const BEFORE = { f: beforeShort("f"), a: beforeShort("a") };
const allBefore = [...BEFORE.f, ...BEFORE.a].flatMap((b) => b.lessons);
export const BEFORE_SHORT = allBefore.filter((l) => !l.own).map((l) => l.key);

export type PlanName = "full" | "short";
/** What a student chose in "My studies". `start` is a day, 2026-12-31. */
export type Study = { plan: PlanName; start: string };
export const STUDY_LANGS = ["en", "km"] as const;
export type StudyLang = (typeof STUDY_LANGS)[number];

/** The days of a plan with their dates. The full plan is 5 days in a row, then 2 free days; the short plan has no free days. */
export function datedPlan({ plan, start }: Study): { date: string; day: Day }[] {
  const on = (n: number) => new Date(Date.parse(`${start}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
  return plan === "short" ? SHORT.map((day, i) => ({ date: on(i), day })) : WEEKS.flat().map((day, i) => ({ date: on(Math.floor(i / 5) * 7 + (i % 5)), day }));
}

export const keysOf = (day: Day) => day.flatMap((p) => (isBlock(p) ? p.lessons.map((l) => l.key) : [p.key]));
const inPlan = (days: Day[]) => days.flat().filter((p): p is Block | Step => isBlock(p) || !p.mock).flatMap((p) => (isBlock(p) ? p.lessons.map((l) => l.key) : [p.key]));
/** Everything a student may tick. A mock exam is not among them: finishing it ticks it. */
export const TICK_KEYS = [...new Set([...inPlan(WEEKS.flat()), ...inPlan(SHORT)])];

/** Lessons and projects finished, out of those in the student's plan. */
export function studyProgress(training: string[] = [], study?: Study) {
  const own = study?.plan === "short" ? [...allBefore.map((l) => l.key), ...inPlan(SHORT)] : inPlan(WEEKS.flat());
  const parts = own.filter((k) => !k.startsWith("x-"));
  return { done: parts.filter((k) => training.includes(k)).length, total: parts.length };
}
/** The same per course, for the courses in the student's plan. */
export function courseProgress(training: string[], study?: Study) {
  const plan = study?.plan === "short" ? [...BEFORE.f, ...BEFORE.a, ...SHORT.flat()] : WEEKS.flat(2);
  return (Object.keys(PLAN_COURSES) as CourseKey[]).map((c) => {
    const keys = plan.filter(isBlock).filter((b) => b.course === c).flatMap((b) => b.lessons.filter((l) => !l.own).map((l) => l.key));
    return { name: PLAN_COURSES[c].name, done: keys.filter((k) => training.includes(k)).length, total: keys.length };
  }).filter((c) => c.total);
}
/** The whole way of a student's plan in its order, for the team: every lesson and project once, and the mock exams. */
export function studyPath(study?: Study): { key: string; name: string; group: string; mock?: MockSet }[] {
  const seen = new Set<string>();
  return (study?.plan === "short" ? [...BEFORE.f, ...BEFORE.a, ...SHORT.flat()] : WEEKS.flat(2))
    .flatMap((p) => (isBlock(p) ? p.lessons.map((l) => ({ key: l.key, name: l.name, group: PLAN_COURSES[p.course].name as string }))
      : [{ key: p.key, name: p.text[0], group: p.mock ? "Mock exams" : p.key.startsWith("p-") ? "Projects" : "Texlink lessons", mock: p.mock }]))
    .filter((x) => !x.key.startsWith("x-") && !seen.has(x.key) && !!seen.add(x.key));
}
/** Lessons of one course in the plan. */
export const lessonsIn = (c: CourseKey) => WEEKS.flat(2).reduce((n, p) => n + (isBlock(p) && p.course === c ? p.lessons.filter((l) => !l.own).length : 0), 0);
