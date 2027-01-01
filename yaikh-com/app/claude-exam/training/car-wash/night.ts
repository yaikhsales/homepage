/* Runs the test night with the student's plan. "good" = it worked, "slow" = it worked but took long, "problem" = something went wrong.
 * `text` is a key in the event's `texts`. The logic is from the "Claude Certification class" session, which ran 2,268 plans through it. */
import { CAR_WASH, type Person, type Result } from "./content";

export type Plan = { order: string[]; tools: string[]; jobs: Record<string, string>; screens: Partial<Record<Person, string[]>> };
export type Happened = { id: string; result: Result; text: string; /** For a text with {x}: who had the job that night. */ who?: string };
export const PERSONS = Object.keys(CAR_WASH.people) as Person[];
const isPerson = (x: string) => PERSONS.includes(x as Person);

export function testNight(plan: Plan): Happened[] {
  const who = (job: string) => plan.jobs[job] || "nobody", at = (step: string) => plan.order.indexOf(step), has = (tool: string) => plan.tools.includes(tool);
  const malis = (info: string) => !!plan.screens.malis?.includes(info), out: Happened[] = [], add = (id: string, result: Result, text: string) => out.push({ id, result, text });

  const offer = who("offer");
  if (offer === "agent" || offer === "together") add("free", "good", "ai");
  else if (offer === "code") add("free", "good", "code");
  else if (offer === "nobody") add("free", "problem", "nobody");
  else add("free", "slow", "person");

  const schedule = who("schedule");
  if (schedule === "together") add("sick", "good", "together");
  else if (schedule === "agent") add("sick", "problem", "agent");
  else if (["vanna", "rithy", "sophal"].includes(schedule)) add("sick", "slow", "person");
  else add("sick", "problem", "nobody"); // normal code, Malis, or Piseth, who is sick

  if (who("bookings") === "code") add("double", "good", "code"); else add("double", "problem", "other");

  const keyReady = at("keyIn") >= 0 && at("keyIn") < at("clean") && (["vanna", "piseth", "sophal", "rithy"].includes(who("keys")) || has("locker"));
  if (keyReady) add("alarm", "good", "key"); else add("alarm", "problem", "noKey");

  const photos = at("before") >= 0 && at("before") < at("clean");
  if (photos) {
    if (malis("allPhotos")) add("phone", "problem", "public");
    else if (malis("myPhotos")) add("phone", "good", "private");
    else add("phone", "problem", "unseen");
  }

  if (has("locker")) add("down", "good", "locker");
  else if (has("phone") && malis("comingDown") && who("tell") !== "nobody" && keyReady) add("down", "good", "ready");
  else add("down", "problem", "wait");

  const missing = who("missing");
  if (missing === "agent") add("sunglasses", "problem", "agent");
  else if (["nobody", "code", "malis"].includes(missing)) add("sunglasses", "problem", "nobody");
  else if (!photos) add("sunglasses", "problem", "noPhotos");
  else if (missing === "rithy" || missing === "together") add("sunglasses", "good", missing);
  else out.push({ id: "sunglasses", result: "slow", text: "other", who: missing }); // Rithy wants to decide this
  return out;
}
export const allGood = (night: Happened[]) => night.every((e) => e.result !== "problem");
/** Part 5: who the student chooses for an upgrade -> key in `results`. */
export const upgradeKey = (who: string) => (isPerson(who) ? "person" : who);
