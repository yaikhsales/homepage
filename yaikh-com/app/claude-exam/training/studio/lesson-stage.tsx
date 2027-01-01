"use client";

/* Our lesson on the stage. Its texts are loaded only when the first lesson opens. */
import type { StudyLang } from "@/lib/exam-plan";
import LessonClient from "../[lesson]/lesson-client";
import { viewOf } from "../lesson-view";

export default function LessonStage({ slug, no, lang }: { slug: string; no: string; lang: StudyLang }) {
  const view = viewOf(slug);
  return view && <LessonClient key={slug} view={view} no={no} start={[]} lang={lang} />;
}
