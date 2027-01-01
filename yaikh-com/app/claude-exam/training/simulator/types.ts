/* A lesson for the simulator (Gamini, 2027-01-01: "all our practical use this method"): four towers, one small step at a time. */
import type { Pair } from "@/lib/exam-training";
import type { KeyChoice } from "../key-lesson";

/** What a cell shows when it has run. `asks` = it sends something to Claude. */
export type Show = { text: string; error?: boolean; asks?: boolean };
export type Who = "malis" | "sophal" | "customer";
export type Step = {
  id: string; say: Pair[]; see?: Pair; help?: Pair; /** The customer's phone shows the last result under this question. */ phone?: { who: Who; asked: string };
  do: { type: "newFile"; name: string; /** To paste in the new file. */ text?: string } | { type: "file"; file: string; text: string } | { type: "cell"; cell: number; code: string }
    | { type: "edit"; cell: number; from: string; to: string; run: number[] } | { type: "choose"; choices: KeyChoice[] };
  /** For "cell" and "edit": one for each cell that runs, in this order. */ shows?: Show[];
};
export type Lesson = {
  /** Files from an earlier lesson: they stand there, closed. */ files: string[];
  /** Cells that use the result of other cells: { 5: [4] } = cell 5 reads what cell 4 brought. */ needs: Record<number, number[]>;
  /** "{practiceKey}" in a text stands for the key that the page makes. */ stages: { id: string; title: Pair; steps: Step[] }[];
  /** What a line of code means, by cell. */ notes: Record<number, { find: string; text: Pair }[]>;
  done: Pair;
};
/** The parts of a response of Claude. */
export type Part = "content" | "model" | "role" | "stop_reason" | "usage" | "ThinkingBlock";
