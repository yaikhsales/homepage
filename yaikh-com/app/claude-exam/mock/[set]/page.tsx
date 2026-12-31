/* /claude-exam/mock/1 and /2 — the timed mock exams, for an accepted student. */
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { LangProvider } from "../../../i18n";
import { acceptedStudent } from "@/lib/exam-students";
import type { MockSet } from "@/lib/exam-training";
import MockClient from "./mock-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Claude certification mock exam", robots: { index: false } };

export default async function MockPage({ params }: { params: { set: string } }) {
  if (params.set !== "1" && params.set !== "2") notFound();
  const s = await acceptedStudent(cookies());
  if (!s) redirect("/claude-exam/login");
  return <LangProvider remember><MockClient set={Number(params.set) as MockSet} no={s.no} past={s.mocks || []} /></LangProvider>;
}
