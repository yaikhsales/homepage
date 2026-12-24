// CE v2: whole-clip summary (<ID>.study.json) from a saved track, using the page's own measuring core (src/ce/v2/bodyCore.js),
// exactly as the page replays it.  node study.mjs <dir> <ID> pose|face
import fs from "fs"; import path from "path"; import url from "url";
const here = path.dirname(url.fileURLToPath(import.meta.url));
const tmp = path.join(fs.mkdtempSync("/tmp/cvbody-"), "bodyCore.mjs");
fs.copyFileSync(path.join(here, "../../src/ce/v2/bodyCore.js"), tmp);
const C = await import(tmp);
const [dir, id, kind] = process.argv.slice(2);
const T = JSON.parse(fs.readFileSync(path.join(dir, `${id}.${kind}.json`), "utf8"));
const S = kind === "pose" ? C.newPoseState() : C.newFaceState();
const unpack = (a) => { const o = []; for (let i = 0; i + 1 < (a || []).length; i += 2) o.push({ x: a[i], y: a[i + 1] }); return o; };
for (const F of T.frames) {
  if (kind === "pose") C.analysePose(S, (F.p || []).map((lm) => lm.map(([x, y, z, v]) => ({ x, y, z, v }))), F.t);
  else C.analyseFace(S, (F.f || []).map((f) => ({ box: { x: f.box[0], y: f.box[1], w: f.box[2], h: f.box[3] }, bs: f.bs, yaw: f.yaw, pitch: f.pitch, lm: unpack(f.lm) })), F.t);
}
const len = T.dur, s = { ...(kind === "pose" ? C.poseSnapshot(S, len) : C.faceSnapshot(S, len)), len, complete: true };
fs.writeFileSync(path.join(dir, `${id}.study.json`), JSON.stringify(s));
console.log(id, kind, kind === "pose" ? s.workers.map((w) => `${w.id} ${Object.entries(w.per).filter(([, v]) => v > 0.5).map(([k, v]) => k + " " + v.toFixed(1)).join(",")} avgRULA ${w.avgRisk.toFixed(1)}`).join(" | ") : s.faces.map((f) => `${f.id} seen ${f.seen.toFixed(1)} on ${f.onT.toFixed(1)} ${C.EMOTIONS.map((k) => k[0] + f.emoT[k].toFixed(0)).join(" ")} ${f.fatigue.level}`).join(" | "), "alerts", s.alerts.length);
