/* The training program for the Claude Certified Architect, Foundations exam: what to study, in which order.
 *
 * Every course is Claude's own (academy.claude.com, read 2026-12-30), cut down to the lessons that match Anthropic's exam
 * guide v1.1. The guide says cloud provider set-up, streaming, computer use, images, sign-in protocols, token counting and
 * caching details are not on the exam, so those lessons are left out. OURS fills the exam topics those courses do not
 * clearly cover. PROJECTS are the guide's four preparation exercises, in short. Pairs are [English, Khmer]. */
export type Pair = [string, string];

const ACADEMY = "https://academy.claude.com/courses/";
export const COURSES: { key: string; title: string; url: string; lessons: Pair; minutes: number; why: Pair }[] = [
  { key: "c-platform", title: "Claude Platform 101", url: `${ACADEMY}claude-platform-101`, lessons: ["All 13 lessons", "មេរៀនទាំង ១៣"], minutes: 90,
    why: ["How an agent works: the loop, tools, MCP and context.", "របៀបដែល agent ដំណើរការ៖ វដ្តការងារ (loop) tool MCP និង context។"] },
  { key: "c-tools", title: "Tool use with the Messages API", url: `${ACADEMY}tool-use-with-the-messages-api`, lessons: ["Lessons 1 to 3 only", "តែមេរៀនទី ១ ដល់ ៣"], minutes: 30,
    why: ["Tools that Claude chooses correctly, and input that fits your JSON schema.", "ការបង្កើត tool ដែល Claude ជ្រើសបានត្រឹមត្រូវ និងទិន្នន័យដែលត្រូវនឹង JSON schema របស់អ្នក។"] },
  { key: "c-mcp", title: "Build an MCP server", url: `${ACADEMY}build-an-mcp-server`, lessons: ["Lessons 1 to 9 only", "តែមេរៀនទី ១ ដល់ ៩"], minutes: 95,
    why: ["Tool descriptions, error messages, and tools, resources and prompts.", "ការពណ៌នា tool សារកំហុស និងភាពខុសគ្នារវាង tool resource និង prompt។"] },
  { key: "c-code", title: "Claude Code 101", url: `${ACADEMY}claude-code-101`, lessons: ["All 12 lessons", "មេរៀនទាំង ១២"], minutes: 90,
    why: ["Daily work with Claude Code: plan mode, CLAUDE.md, skills and hooks.", "ការងារប្រចាំថ្ងៃជាមួយ Claude Code៖ plan mode CLAUDE.md skill និង hook។"] },
  { key: "c-action", title: "Claude Code in action", url: `${ACADEMY}claude-code-in-action`, lessons: ["All 9 lessons", "មេរៀនទាំង ៩"], minutes: 60,
    why: ["Longer work, rules that must hold, and automatic checks on GitHub.", "ការងារវែងៗ ច្បាប់ដែលត្រូវតែគោរព និងការពិនិត្យស្វ័យប្រវត្តិនៅលើ GitHub។"] },
  { key: "c-skills", title: "Introduction to agent skills", url: `${ACADEMY}introduction-to-agent-skills`, lessons: ["All 6 lessons", "មេរៀនទាំង ៦"], minutes: 60,
    why: ["Write a skill, limit its tools, and share it with a team.", "ការសរសេរ skill ការកំណត់ tool ដែលវាអាចប្រើ និងការចែករំលែកជាមួយក្រុម។"] },
  { key: "c-subagents", title: "Introduction to subagents", url: `${ACADEMY}introduction-to-subagents`, lessons: ["All 4 lessons", "មេរៀនទាំង ៤"], minutes: 30,
    why: ["When to give work to a subagent, and what it must report back.", "ពេលណាត្រូវប្រគល់ការងារឱ្យ subagent និងអ្វីដែលវាត្រូវរាយការណ៍មកវិញ។"] },
  { key: "c-context", title: "Give Claude the right context", url: `${ACADEMY}give-claude-the-right-context`, lessons: ["Lessons 3, 8, 9, 10 and 11 only", "តែមេរៀនទី ៣ ៨ ៩ ១០ និង ១១"], minutes: 50,
    why: ["Show sources, send work in batches, and keep long tasks on track.", "ការបង្ហាញប្រភព ការផ្ញើការងារជា batch និងការរក្សាការងារវែងៗឱ្យដើរត្រូវផ្លូវ។"] },
];
export const COURSE_MINUTES = COURSES.reduce((n, c) => n + c.minutes, 0);

export const OURS: { key: string; slug: string; title: Pair; topic: Pair; minutes: number }[] = [
  { key: "l-agents", slug: "agent-sdk", title: ["The Claude Agent SDK", "Claude Agent SDK"], topic: ["Agents, 27% of the exam", "Agent ២៧% នៃការប្រឡង"], minutes: 30 },
  { key: "l-prompts", slug: "prompts-and-output", title: ["Clear prompts and checked output", "Prompt ច្បាស់លាស់ និងលទ្ធផលដែលបានពិនិត្យ"], topic: ["Prompts and output, 20% of the exam", "Prompt និងលទ្ធផល ២០% នៃការប្រឡង"], minutes: 30 },
  { key: "l-team", slug: "claude-code-for-teams", title: ["Claude Code rules for a team", "ច្បាប់ Claude Code សម្រាប់ក្រុម"], topic: ["Claude Code, 20% of the exam", "Claude Code ២០% នៃការប្រឡង"], minutes: 25 },
  { key: "l-reliable", slug: "errors-and-people", title: ["Errors, people and sources", "កំហុស មនុស្ស និងប្រភព"], topic: ["Reliability, 15% of the exam", "ភាពអាចទុកចិត្តបាន ១៥% នៃការប្រឡង"], minutes: 30 },
];

export const PROJECTS: { key: string; title: Pair; text: Pair }[] = [
  { key: "p-support", title: ["A helper agent with several tools", "Agent ជំនួយដែលមាន tool ច្រើន"],
    text: ["Give it 3 or 4 tools, clear error answers, one rule enforced by a hook, and a way to pass a case to a person.", "ផ្តល់ tool ៣ ឬ ៤ ចម្លើយកំហុសច្បាស់លាស់ ច្បាប់មួយដែលអនុវត្តដោយ hook និងវិធីប្រគល់ករណីទៅមនុស្ស។"] },
  { key: "p-code", title: ["Claude Code set up for a team", "ការរៀបចំ Claude Code សម្រាប់ក្រុម"],
    text: ["Write a CLAUDE.md, two rules for certain files, one skill, and connect one MCP server.", "សរសេរ CLAUDE.md ច្បាប់ពីរសម្រាប់ឯកសារជាក់លាក់ skill មួយ និងតភ្ជាប់ MCP server មួយ។"] },
  { key: "p-extract", title: ["Read documents into clean data", "បម្លែងឯកសារទៅជាទិន្នន័យស្អាត"],
    text: ["Use a JSON schema, check the result, ask again with the exact error, and send many documents in one batch.", "ប្រើ JSON schema ពិនិត្យលទ្ធផល សួរម្តងទៀតដោយបញ្ជាក់កំហុស និងផ្ញើឯកសារច្រើនក្នុង batch តែមួយ។"] },
  { key: "p-research", title: ["A research team of agents", "ក្រុម agent សម្រាប់ស្រាវជ្រាវ"],
    text: ["One coordinator and two subagents working at the same time. Keep every source, and carry on when one fails.", "Coordinator មួយ និង subagent ពីរធ្វើការក្នុងពេលតែមួយ។ រក្សាប្រភពទាំងអស់ ហើយបន្តការងារ ទោះបីមួយបរាជ័យក៏ដោយ។"] },
];

/** What a student ticks off, in order. */
export const TRAINING_KEYS = [...COURSES, ...OURS, ...PROJECTS].map((x) => x.key);

export const MOCK_MINUTES = 120;
/** Our own advice, not Anthropic's: the real pass mark is a scaled 720 of 1,000, which is not 72%. */
export const READY_PERCENT = 80;
export type MockSet = 1 | 2;
export type MockResult = { set: MockSet; at: string; right: number; total: number; topics: Record<string, [number, number]> };
export const percent = (r: { right: number; total: number }) => Math.round((r.right / r.total) * 100);

/** Exam domain number → its words in app/claude-exam/copy.ts. */
export const DOMAIN_COPY: Record<string, string> = { 1: "t1", 2: "t4", 3: "t2", 4: "t3", 5: "t5" };
