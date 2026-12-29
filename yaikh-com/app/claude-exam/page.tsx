/* /claude-exam — "Claude Certification Exam" in the top menu (Gamini, 2026-12-29).
 *
 * What the Claude certification exams are, and registering with Yai as the Claude partner. Facts come ONLY from
 * Anthropic's own announcement and Pearson's exam page (SOURCE and PEARSON in exam-client.tsx, read 2026-12-29). Prices, pass marks and
 * question counts are left out on purpose: those pages do not give them and other sites disagree. */
import { LangProvider } from "../i18n";
import ExamClient from "./exam-client";

export const metadata = {
  title: "Claude Certification Exam",
  description: "The Claude certification exams by Anthropic in two paths, Architect and Developer: awareness, foundation, professional. Register with Yai. Free training for Cambodian citizens.",
};

export default function ClaudeExamPage() {
  return <LangProvider remember><ExamClient /></LangProvider>;
}
