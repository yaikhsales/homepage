/* A lesson for the simulator (Gamini, 2027-01-01: "all our practical use this method"): four towers, one small step at a time. */
import type { Pair } from "@/lib/exam-training";
import type { KeyChoice } from "../key-lesson";

/** What a cell shows when it has run. `asks` = it sends something to Claude. */
export type Show = { /** A pair = an answer in the chat, in the language of the student. */ text: string | Pair; error?: boolean; asks?: boolean };
export type Who = "malis" | "sophal" | "customer";
/** One way to repair a broken app: what changes in the code and what comes out then. */
export type Repair = KeyChoice & { edits: { cell: number; from: string; to: string }[]; out: string | Pair };
export type Step = {
  id: string; say: Pair[]; see?: Pair; help?: Pair; /** The customer's phone shows the last result under this question. */ phone?: { who?: Who; /** In place of `who`. */ name?: Pair; asked: string | Pair; /** In place of the result. */ text?: string };
  do: { type: "newFile"; name: string; /** To paste in the new file. */ text?: string } | { type: "file"; file: string; text: string } | { type: "cell"; cell: number; code: string }
    | { type: "edit"; cell: number; from: string; to: string; run: number[] } | { type: "choose"; choices: KeyChoice[] }
    | { type: "ready"; file: string; /** The code is there already; the student only runs it. */ cells: Record<number, string>; run: number[] }
    | { type: "fix"; /** The code runs up to this cell. */ show: number; before: string | Pair; choices: Repair[] };
  /** For "cell", "edit" and "ready": one for each cell that runs, in this order. */ shows?: Show[];
};
export type Lesson = {
  /** Nothing to type: one cell stands in tower 2 as a page to read, and tower 3 is the customer's phone. */ page?: { cell: number; title: Pair };
  /** Files from an earlier lesson: they stand there, closed. */ files: string[]; /** The notebook with its code from the beginning. */ begin?: { file: string; cells: Record<number, string> };
  /** Cells that use the result of other cells: { 5: [4] } = cell 5 reads what cell 4 brought. */ needs: Record<number, number[]>;
  /** "{practiceKey}" in a text stands for the key that the page makes. */ stages: { id: string; title: Pair; steps: Step[] }[];
  /** What a line of code means, by cell. */ notes: Record<number, { find: string; text: Pair }[]>;
  done: Pair;
};
/** The parts of a response of Claude. */
export type Part = "content" | "model" | "role" | "stop_reason" | "usage" | "ThinkingBlock";
