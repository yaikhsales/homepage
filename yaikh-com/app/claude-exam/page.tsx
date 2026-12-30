/* /claude-exam — "Claude Certification Exam" in the top menu (Gamini, 2026-12-29, redone 2026-12-30).
 *
 * First the two ways in: free training for Cambodian citizens, paid training for international students. Each opens
 * /claude-exam/<track>, the step-by-step plan with the enrolment form. Under them, the exams in two paths. */
import { LangProvider } from "../i18n";
import ExamClient from "./exam-client";

export const metadata = {
  title: "Claude Certification Exam",
  description: "Prepare for the Claude certification exams by Anthropic with Yai: free training for Cambodian citizens, yearly training for international students, and a step-by-step plan to the exam.",
};

export default function ClaudeExamPage() {
  return <LangProvider remember><ExamClient /></LangProvider>;
}
