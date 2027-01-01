"use client";

/* "Making a request", Anthropic's lesson 287725, as our practice. */
import type { StudyLang } from "@/lib/exam-plan";
import { REQUEST_LESSON } from "../request-lesson";
import CodePractice from "./code-client";

export default function Request({ no, lang }: { no: string; lang: StudyLang }) { return <CodePractice id="287725" lesson={REQUEST_LESSON} no={no} lang={lang} />; }
