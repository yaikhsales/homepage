/* /claude-exam/cambodia and /claude-exam/international — the plan step by step, and the enrolment form.
 * Same page for both; only the price and the first rule differ. Exam facts: see lib/exam-program.ts. */
import { notFound } from "next/navigation";
import { LangProvider } from "../../i18n";
import { isTrack, TRACKS } from "@/lib/exam-program";
import PlanClient from "./plan-client";

export const dynamicParams = false;
export const generateStaticParams = () => TRACKS.map((track) => ({ track }));
export const metadata = {
  title: "Your plan to the Claude Certified Architect exam",
  description: "Step by step from enrolment to the Claude Certified Architect Foundations exam, in Khmer and English.",
};

export default function PlanPage({ params }: { params: { track: string } }) {
  if (!isTrack(params.track)) notFound();
  return <LangProvider remember><PlanClient track={params.track} /></LangProvider>;
}
