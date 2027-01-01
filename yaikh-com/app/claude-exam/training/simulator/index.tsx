"use client";

/* All lessons on the simulator. A new one: its file here, its number in SIMULATOR (lib/exam-plan.ts) and its texts in our-lessons.ts. */
import type { StudyLang } from "@/lib/exam-plan";
import { L287725 } from "./l287725";
import { L287727 } from "./l287727";
import { L287735 } from "./l287735";
import { L287733 } from "./l287733";
import Simulator from "./simulator";
import type { Lesson } from "./types";

const LESSONS: Record<string, Lesson> = { "287725": L287725, "287727": L287727, "287733": L287733, "287735": L287735 };
export default function SimulatorLesson({ id, no, lang }: { /** The number of Anthropic's lesson. */ id: string; no: string; lang: StudyLang }) { return <Simulator key={id} id={id} lesson={LESSONS[id]} no={no} lang={lang} />; }
