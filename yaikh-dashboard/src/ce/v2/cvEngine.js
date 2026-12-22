// CE v2 · AI Motion — the real in-browser vision engine (no server, nothing uploaded).
//   • MediaPipe Hand Landmarker (Google, Apache-2.0): 21 landmarks per hand, left/right, GPU delegate → CPU fallback.
//   • YOLOX-Nano ONNX (Megvii, Apache-2.0, COCO-80) on onnxruntime-web (MIT), run every few frames.
// Libraries come from jsDelivr (pinned versions) and the model files from /experience/cv, so none of this is in
// the main bundle — the engine is only fetched when a visitor opens AI Motion and starts a real video.
const MP_VER = "0.10.14";
const ORT_VER = "1.17.3";
const MP_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VER}/vision_bundle.mjs`;
const MP_WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VER}/wasm`;
const HAND_MODEL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const ORT_URL = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_VER}/dist/ort.min.js`;
const ORT_WASM = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_VER}/dist/`;
const YOLO_URL = (process.env.PUBLIC_URL || "") + "/cv/yolox_nano.onnx";
const YOLO_SIZE = 416;

// COCO-80 names (YOLOX order) and the factory label we show for the ones that matter on a sewing floor.
const COCO = ["person", "bicycle", "car", "motorcycle", "airplane", "bus", "train", "truck", "boat", "traffic light", "fire hydrant", "stop sign", "parking meter", "bench", "bird", "cat", "dog", "horse", "sheep", "cow", "elephant", "bear", "zebra", "giraffe", "backpack", "umbrella", "handbag", "tie", "suitcase", "frisbee", "skis", "snowboard", "sports ball", "kite", "baseball bat", "baseball glove", "skateboard", "surfboard", "tennis racket", "bottle", "wine glass", "cup", "fork", "knife", "spoon", "bowl", "banana", "apple", "sandwich", "orange", "broccoli", "carrot", "hot dog", "pizza", "donut", "cake", "chair", "couch", "potted plant", "bed", "dining table", "toilet", "tv", "laptop", "mouse", "remote", "keyboard", "cell phone", "microwave", "oven", "toaster", "sink", "refrigerator", "book", "clock", "vase", "scissors", "teddy bear", "hair drier", "toothbrush"];
const FACTORY = {
  person: "person", scissors: "scissors", knife: "cutter", "dining table": "sewing table", bench: "work bench", chair: "chair",
  handbag: "bundle", backpack: "bundle", suitcase: "carton", bottle: "bottle", cup: "cup", "cell phone": "phone", tie: "garment",
  book: "ticket / tag", clock: "clock", laptop: "laptop", tv: "monitor", keyboard: "keyboard", remote: "remote",
  microwave: "machine", oven: "machine", toaster: "machine", sink: "sink", refrigerator: "cabinet", "hair drier": "iron",
  "teddy bear": "garment", umbrella: "hanger", toothbrush: "brush", vase: "spool", bowl: "tray", mouse: "mouse",
  // COCO has no sewing machine or fabric: on a sewing floor a "vehicle" is the machine head and an "animal" a fabric pile
  airplane: "machine", car: "machine", truck: "machine", bus: "machine", train: "machine", motorcycle: "machine", bicycle: "machine", boat: "machine",
  cat: "fabric", dog: "fabric", bird: "fabric", horse: "fabric", sheep: "fabric", cow: "fabric", bear: "fabric", kite: "fabric", bed: "fabric", couch: "fabric",
};
export const labelOf = (i) => FACTORY[COCO[i]] || COCO[i];

let loading = null;
const importUrl = (u) => new Function("u", "return import(u)")(u); // eslint-disable-line no-new-func
const loadScript = (src) => new Promise((ok, bad) => {
  if (window.ort) return ok();
  const s = document.createElement("script"); s.src = src; s.async = true; s.crossOrigin = "anonymous";
  s.onload = () => ok(); s.onerror = () => bad(new Error("Could not load " + src)); document.head.appendChild(s);
});
const fetchWithProgress = async (url, onBytes) => {
  const r = await fetch(url); if (!r.ok) throw new Error(url + " → " + r.status);
  const total = Number(r.headers.get("content-length")) || 0;
  if (!r.body || !total) { const b = new Uint8Array(await r.arrayBuffer()); onBytes(1); return b; }
  const reader = r.body.getReader(); const parts = []; let got = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length; onBytes(got / total); }
  const out = new Uint8Array(got); let o = 0; parts.forEach((p) => { out.set(p, o); o += p.length; }); return out;
};

/** Load both engines once. onProgress(0..1, text). Resolves to { hands, yolo, backend }. */
const listeners = new Set();
export function loadEngine(onProgress = () => {}) {
  listeners.add(onProgress);
  if (loading) return loading;
  loading = (async () => {
    const prog = { lib: 0, hand: 0, yolo: 0, ort: 0 };
    const tell = (txt) => listeners.forEach((f) => { try { f(prog.lib * 0.1 + prog.hand * 0.45 + prog.ort * 0.1 + prog.yolo * 0.35, txt); } catch (e) { /* gone */ } });
    tell("Loading MediaPipe…");
    const [vision, handBytes, , yoloBytes] = await Promise.all([
      importUrl(MP_URL).then((m) => { prog.lib = 1; tell("MediaPipe ready"); return m; }),
      fetchWithProgress(HAND_MODEL, (f) => { prog.hand = f; tell("Hand model " + Math.round(f * 100) + "%"); }),
      loadScript(ORT_URL).then(() => { prog.ort = 1; tell("ONNX runtime ready"); }),
      fetchWithProgress(YOLO_URL, (f) => { prog.yolo = f; tell("YOLOX model " + Math.round(f * 100) + "%"); }),
    ]);
    const fileset = await vision.FilesetResolver.forVisionTasks(MP_WASM);
    const mk = (delegate) => vision.HandLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetBuffer: handBytes, delegate }, runningMode: "VIDEO", numHands: 2,
      minHandDetectionConfidence: 0.4, minHandPresenceConfidence: 0.4, minTrackingConfidence: 0.4,
    });
    let hands, backend = "GPU";
    try { hands = await mk("GPU"); } catch (e) { hands = await mk("CPU"); backend = "CPU"; }
    const ort = window.ort; ort.env.wasm.wasmPaths = ORT_WASM; ort.env.wasm.numThreads = 1;
    const yolo = await ort.InferenceSession.create(yoloBytes, { executionProviders: ["wasm"], graphOptimizationLevel: "all" });
    listeners.forEach((f) => { try { f(1, "Engine ready (" + backend + ")"); } catch (e) { /* gone */ } }); listeners.clear();
    return { hands, yolo, backend, ort, mk };
  })();
  loading.catch(() => { loading = null; });
  return loading;
}

// A second (third…) video on the same page gets its own hand tracker (MediaPipe VIDEO mode tracks one
// stream), sharing the loaded models and the YOLOX session.
const slots = {};
export function loadEngineFor(slot, onProgress = () => {}) {
  if (!slot) return loadEngine(onProgress);
  if (!slots[slot]) {
    slots[slot] = loadEngine(onProgress).then(async (e) => { let hands; try { hands = await e.mk(e.backend); } catch (x) { hands = await e.mk("CPU"); } return { ...e, hands }; });
    slots[slot].catch(() => { delete slots[slot]; });
  } else listeners.add(onProgress);
  return slots[slot];
}
let yLock = Promise.resolve(); // one YOLOX run at a time when two videos share the session

// ---- YOLOX pre/post-processing (BGR 0–255, letterbox top-left with 114, grid decode, NMS) ----
let grid = null;
const buildGrid = () => {
  const g = [];
  [8, 16, 32].forEach((s) => { const n = YOLO_SIZE / s; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) g.push([x, y, s]); });
  return g;
};
const iou = (a, b) => {
  const x1 = Math.max(a.x, b.x), y1 = Math.max(a.y, b.y), x2 = Math.min(a.x + a.w, b.x + b.w), y2 = Math.min(a.y + a.h, b.y + b.h);
  const i = Math.max(0, x2 - x1) * Math.max(0, y2 - y1); return i / (a.w * a.h + b.w * b.h - i + 1e-6);
};
let pre = null;
/** Run YOLOX on a video frame. Returns boxes in normalised 0..1 coordinates. */
export async function detectObjects(eng, video, conf = 0.35) {
  const W = video.videoWidth, H = video.videoHeight; if (!W || !H) return [];
  if (!pre) { pre = document.createElement("canvas"); pre.width = pre.height = YOLO_SIZE; }
  const r = Math.min(YOLO_SIZE / W, YOLO_SIZE / H), nw = Math.round(W * r), nh = Math.round(H * r);
  const cx = pre.getContext("2d", { willReadFrequently: true });
  cx.fillStyle = "rgb(114,114,114)"; cx.fillRect(0, 0, YOLO_SIZE, YOLO_SIZE); cx.drawImage(video, 0, 0, nw, nh);
  const px = cx.getImageData(0, 0, YOLO_SIZE, YOLO_SIZE).data, N = YOLO_SIZE * YOLO_SIZE, inp = new Float32Array(3 * N);
  for (let i = 0; i < N; i++) { inp[i] = px[i * 4 + 2]; inp[N + i] = px[i * 4 + 1]; inp[2 * N + i] = px[i * 4]; }
  const run = () => eng.yolo.run({ images: new eng.ort.Tensor("float32", inp, [1, 3, YOLO_SIZE, YOLO_SIZE]) });
  const job = yLock.then(run, run); yLock = job.catch(() => {});
  const out = await job;
  const d = out[eng.yolo.outputNames[0]].data; if (!grid) grid = buildGrid();
  const cand = [];
  for (let i = 0; i < grid.length; i++) {
    const o = i * 85, obj = d[o + 4]; if (obj < conf * 0.6) continue;
    let best = 0, bc = 0; for (let c = 0; c < 80; c++) { const v = d[o + 5 + c]; if (v > best) { best = v; bc = c; } }
    const sc = obj * best; if (sc < conf) continue;
    const [gx, gy, s] = grid[i], x = (d[o] + gx) * s, y = (d[o + 1] + gy) * s, w = Math.exp(d[o + 2]) * s, hh = Math.exp(d[o + 3]) * s;
    cand.push({ cls: bc, score: sc, x: (x - w / 2) / r / W, y: (y - hh / 2) / r / H, w: w / r / W, h: hh / r / H });
  }
  cand.sort((a, b) => b.score - a.score);
  const keep = [];
  cand.forEach((c) => { if (keep.length < 30 && !keep.some((k) => k.cls === c.cls && iou(k, c) > 0.45)) keep.push(c); });
  return keep.map((k) => ({ ...k, label: labelOf(k.cls) }));
}

/** Hand landmarks for the current frame: [{ side: "L"|"R", score, lm: [{x,y,z}×21] }]. */
export function detectHands(eng, video, tsMs) {
  const res = eng.hands.detectForVideo(video, tsMs);
  return (res.landmarks || []).map((lm, i) => {
    const hd = (res.handedness || res.handednesses || [])[i]; const cat = hd && hd[0];
    // MediaPipe labels assume a mirrored selfie image; for a factory camera facing the worker we flip it.
    const name = cat ? cat.categoryName || cat.displayName : i ? "Left" : "Right";
    return { side: name === "Left" ? "R" : "L", score: cat ? cat.score : 0.5, lm };
  });
}

export const HAND_LINKS = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];
