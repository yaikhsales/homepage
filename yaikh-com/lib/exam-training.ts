/* Our own parts of the training for the Claude Certified Architect, Foundations exam. OURS fills the exam topics that
 * Anthropic's courses do not clearly cover. PROJECTS are the four preparation exercises of Anthropic's exam guide v1.1, in
 * short. Pairs are [English, Khmer]. The courses and the day by day plan: lib/exam-plan.ts. */
export type Pair = [string, string];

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

export const MOCK_MINUTES = 120;
/** Our own advice, not Anthropic's: the real pass mark is a scaled 720 of 1,000, which is not 72%. */
export const READY_PERCENT = 80;
export type MockSet = 1 | 2;
export type MockResult = { set: MockSet; at: string; right: number; total: number; topics: Record<string, [number, number]> };
export const percent = (r: { right: number; total: number }) => Math.round((r.right / r.total) * 100);

/** Exam domain number → its words in app/claude-exam/copy.ts. */
export const DOMAIN_COPY: Record<string, string> = { 1: "t1", 2: "t4", 3: "t2", 4: "t3", 5: "t5" };
