// Writes public/cv/ie/IE*.workhour.json from the AI Motion engine's saved studies (public/cv/ie/IE*.study.json):
// each clip's real work cycles (cycle marks) with their Pick / Sew / Adjust / Place split and PK lane boxes.
// Usage: node scripts/ce-workhour.mjs   (from yaikh-dashboard/)
import { readFileSync, writeFileSync, existsSync, copyFileSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";

const dir = "public/cv/ie";
// workHourCore.js is plain ESM in src/; copy it as .mjs so Node loads it as a module
const tmp = join(mkdtempSync(join(tmpdir(), "wh-")), "core.mjs");
copyFileSync("src/ce/v2/workHourCore.js", tmp);
const { workhourFile } = await import(pathToFileURL(tmp).href);
for (const id of ["IE17", "IE18", "IE19", "IE20", "IE21"]) {
  const f = join(dir, id + ".study.json");
  if (!existsSync(f)) { console.log(id, "no study — skipped"); continue; }
  const out = workhourFile(id, JSON.parse(readFileSync(f, "utf8")));
  writeFileSync(join(dir, id + ".workhour.json"), JSON.stringify(out));
  console.log(id, out.cycles.length, "cycles", out.cycles.map((c) => c.cyc).join(" / "));
}
