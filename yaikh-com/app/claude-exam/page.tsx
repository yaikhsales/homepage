/* /claude-exam — "Claude Certification Exam" in the top menu (Gamini, 2026-12-29).
 *
 * What the Claude certification exams are, and registering with Yai as the Claude partner. Facts come ONLY from
 * Anthropic's own announcement (SOURCE in exam-client.tsx, dated 23 July 2026, read 2026-12-29). Prices, pass marks and
 * question counts are left out on purpose: that page does not give them and other sites disagree. */
import { LangProvider } from "../i18n";
import ExamClient from "./exam-client";

export const metadata = {
  title: "Claude Certification Exam",
  description: "The four Claude certification exams by Anthropic: who each one is for, who can take them, and how to register with Yai.",
};

export default function ClaudeExamPage() {
  return <LangProvider remember><ExamClient /></LangProvider>;
}
