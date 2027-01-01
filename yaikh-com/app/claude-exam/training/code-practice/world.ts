/* What the pretend editor of "Making a request" knows: files, cells and results. Nothing runs. The lesson is played through once, and the book of results
 * from that answers every run of the student, also in another order: a cell knows only what was run before it. */
import type { RequestStep, Show } from "../request-lesson";

/** `key` = the code of this run and everything it depended on. */
export type Out = Show & { n: number; key: string };
export type World = { files: { name: string; text: string }[]; code: Record<number, string>; outs: Record<number, Out>; /** The last answer of Claude that cell 5 can read. */ message?: string; runs: number };
type Book = Record<string, Show>;
const EMPTY: World = { files: [], code: {}, outs: {}, runs: 0 };

/** Cell 4 uses the client and the model of cell 3, cell 5 uses the answer of cell 4. */
const keyOf = (w: World, cell: number) => [cell, w.code[cell], cell === 4 ? w.outs[3]?.key : cell === 5 ? w.message : ""].join("|");
export function runCell(w: World, cell: number, book: Book): World {
  const key = keyOf(w, cell), show = book[key];
  if (!show) return w;
  return { ...w, runs: w.runs + 1, outs: { ...w.outs, [cell]: { ...show, key, n: w.runs + 1 } }, message: cell === 4 && !show.error ? key : w.message };
}
export const putFile = (w: World, name: string, text: string): World => ({ ...w, files: w.files.some((f) => f.name === name) ? w.files.map((f) => (f.name === name ? { name, text } : f)) : [...w.files, { name, text }] });
export const putCode = (w: World, cell: number, code: string): World => ({ ...w, code: { ...w.code, [cell]: code } });

/** The world before each step, and at the end after the last one. */
export function play(steps: RequestStep[]): { worlds: World[]; book: Book } {
  const book: Book = {}, worlds = [EMPTY];
  for (const s of steps) {
    let w = worlds[worlds.length - 1]; const d = s.do;
    if (d.type === "newFile") w = putFile(w, d.name, d.text || "");
    if (d.type === "file") w = putFile(w, d.file, d.text);
    if (d.type === "cell" || d.type === "edit") {
      w = putCode(w, d.cell, d.type === "cell" ? d.code : w.code[d.cell].replace(d.from, d.to));
      (d.type === "cell" ? [d.cell] : d.run).forEach((c, i) => { book[keyOf(w, c)] = s.shows![i]; w = runCell(w, c, book); });
    }
    worlds.push(w);
  }
  return { worlds, book };
}
/** Did the student do this step? `goal` = the world after it. */
export function isDone(s: RequestStep, w: World, goal: World): boolean {
  const d = s.do, file = (n: string) => w.files.find((f) => f.name === n)?.text;
  if (d.type === "newFile") return file(d.name) === (d.text || "");
  if (d.type === "file") return file(d.file) === d.text;
  if (d.type === "choose") return false;
  return (d.type === "cell" ? [d.cell] : d.run).every((c) => w.outs[c]?.key === goal.outs[c].key);
}
/** Spaces at the end of a line and empty lines at the end do not matter. */
export const tidy = (x: string) => x.replace(/\r/g, "").replace(/\u00a0/g, " ").split("\n").map((l) => l.trimEnd()).join("\n").trim();
