/* What the pretend editor knows: files, cells and results. Nothing runs. The lesson is played through once, and the book of results from that answers
 * every run of the student, also in another order: a cell knows only what was run before it. */
import type { Lesson, Show, Step } from "./types";

/** `key` = the code of this run and everything it depended on. */
export type Out = Show & { n: number; key: string; code: string };
export type World = { files: { name: string; text: string }[]; code: Record<number, string>; outs: Record<number, Out>; /** The last run of a cell that worked: later cells read from it. */ good: Record<number, string>; runs: number };
export type Book = { needs: Lesson["needs"]; shows: Record<string, Show> };
const EMPTY: World = { files: [], code: {}, outs: {}, good: {}, runs: 0 };

const keyOf = (w: World, cell: number, needs: Lesson["needs"]) => [cell, w.code[cell], ...(needs[cell] || []).map((c) => w.good[c] || "")].join("|");
export function runCell(w: World, cell: number, { needs, shows }: Book): World {
  const key = keyOf(w, cell, needs), show = shows[key];
  if (!show) return w;
  return { ...w, runs: w.runs + 1, outs: { ...w.outs, [cell]: { ...show, key, code: w.code[cell], n: w.runs + 1 } }, good: show.error ? w.good : { ...w.good, [cell]: key } };
}
export const putFile = (w: World, name: string, text: string): World => ({ ...w, files: w.files.some((f) => f.name === name) ? w.files.map((f) => (f.name === name ? { name, text } : f)) : [...w.files, { name, text }] });
export const putCode = (w: World, cell: number, code: string): World => ({ ...w, code: { ...w.code, [cell]: code } });

/** The world before each step, and at the end after the last one. */
export function play(steps: Step[], needs: Lesson["needs"]): { worlds: World[]; book: Book } {
  const book: Book = { needs, shows: {} }, worlds = [EMPTY];
  for (const s of steps) {
    let w = worlds[worlds.length - 1]; const d = s.do;
    if (d.type === "newFile") w = putFile(w, d.name, d.text || "");
    if (d.type === "file") w = putFile(w, d.file, d.text);
    if (d.type === "cell" || d.type === "edit") {
      w = putCode(w, d.cell, d.type === "cell" ? d.code : w.code[d.cell].replace(d.from, d.to));
      (d.type === "cell" ? [d.cell] : d.run).forEach((c, i) => { book.shows[keyOf(w, c, needs)] = s.shows![i]; w = runCell(w, c, book); });
    }
    worlds.push(w);
  }
  return { worlds, book };
}
/** Did the student do this step? `goal` = the world after it. */
export function isDone(s: Step, w: World, goal: World): boolean {
  const d = s.do, file = (n: string) => w.files.find((f) => f.name === n)?.text;
  if (d.type === "newFile") return file(d.name) === (d.text || "");
  if (d.type === "file") return file(d.file) === d.text;
  if (d.type === "choose") return false;
  return (d.type === "cell" ? [d.cell] : d.run).every((c) => w.outs[c]?.key === goal.outs[c].key);
}
/** Spaces at the end of a line and empty lines at the end do not matter. */
export const tidy = (x: string) => x.replace(/\r/g, "").replace(/\u00a0/g, " ").split("\n").map((l) => l.trimEnd()).join("\n").trim();
