// CE v2 · AI Standing / AI Feeling — the in-browser engines (no server, nothing uploaded):
//   • MediaPipe Pose Landmarker (full, float16) — 33 body landmarks for up to 4 people;
//   • MediaPipe Face Landmarker (float16) — 478 face landmarks + 52 blendshapes + head pose for up to 3 faces.
// Same pinned MediaPipe build as AI Motion (cvEngine.js); each engine is fetched only when its page runs a video.
const MP_VER = "0.10.14";
const MP_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VER}/vision_bundle.mjs`;
const MP_WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VER}/wasm`;
const MODEL = {
  pose: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task",
  face: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
};
const importUrl = (u) => new Function("u", "return import(u)")(u); // eslint-disable-line no-new-func
const fetchWithProgress = async (url, onBytes) => {
  const r = await fetch(url); if (!r.ok) throw new Error(url + " → " + r.status);
  const total = Number(r.headers.get("content-length")) || 0;
  if (!r.body || !total) { const b = new Uint8Array(await r.arrayBuffer()); onBytes(1); return b; }
  const reader = r.body.getReader(); const parts = []; let got = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length; onBytes(got / total); }
  const out = new Uint8Array(got); let o = 0; parts.forEach((p) => { out.set(p, o); o += p.length; }); return out;
};

const loading = {};
/** Load one engine ("pose" | "face") once. onProgress(0..1, text). Resolves to { det, backend, vision, kind }. */
export function loadBody(kind, onProgress = () => {}) {
  if (loading[kind]) return loading[kind];
  loading[kind] = (async () => {
    const prog = { lib: 0, model: 0 };
    const tell = (txt) => onProgress(prog.lib * 0.15 + prog.model * 0.85, txt);
    tell("Loading MediaPipe…");
    const [vision, bytes] = await Promise.all([
      importUrl(MP_URL).then((m) => { prog.lib = 1; tell("MediaPipe ready"); return m; }),
      fetchWithProgress(MODEL[kind], (f) => { prog.model = f; tell((kind === "pose" ? "Pose" : "Face") + " model " + Math.round(f * 100) + "%"); }),
    ]);
    const fileset = await vision.FilesetResolver.forVisionTasks(MP_WASM);
    const mk = (delegate) => (kind === "pose"
      ? vision.PoseLandmarker.createFromOptions(fileset, { baseOptions: { modelAssetBuffer: bytes, delegate }, runningMode: "VIDEO", numPoses: 4, minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5 })
      : vision.FaceLandmarker.createFromOptions(fileset, { baseOptions: { modelAssetBuffer: bytes, delegate }, runningMode: "VIDEO", numFaces: 3, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true, minFaceDetectionConfidence: 0.4, minFacePresenceConfidence: 0.4, minTrackingConfidence: 0.4 }));
    let det, backend = "GPU";
    try { det = await mk("GPU"); } catch (e) { det = await mk("CPU"); backend = "CPU"; }
    onProgress(1, "Engine ready (" + backend + ")");
    return { det, backend, vision, kind };
  })();
  loading[kind].catch(() => { loading[kind] = null; });
  return loading[kind];
}

/** People in the frame: [[{x,y,z,v}×33], …]. */
export function detectPose(eng, src, tsMs) {
  const res = eng.det.detectForVideo(src, tsMs);
  return (res.landmarks || []).map((lm) => lm.map((p) => ({ x: p.x, y: p.y, z: p.z, v: p.visibility == null ? 1 : p.visibility })));
}

// head pose from the 4×4 face transform (row- or column-major — the translation tells which)
const headAngles = (m) => {
  const d = m && (m.data || m); if (!d || d.length < 16) return { yaw: 0, pitch: 0 };
  const colMajor = Math.abs(d[14]) > Math.abs(d[11]);
  const R = (i, j) => (colMajor ? d[j * 4 + i] : d[i * 4 + j]);
  return { pitch: (Math.atan2(R(2, 1), R(2, 2)) * 180) / Math.PI, yaw: (Math.asin(-Math.max(-1, Math.min(1, R(2, 0)))) * 180) / Math.PI };
};
/** Faces in the frame: [{ box, bs, yaw, pitch, lm }]. */
export function detectFace(eng, src, tsMs) {
  const res = eng.det.detectForVideo(src, tsMs);
  return (res.faceLandmarks || []).map((lm, i) => {
    let x0 = 1, y0 = 1, x1 = 0, y1 = 0; lm.forEach((p) => { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); });
    const cats = (res.faceBlendshapes && res.faceBlendshapes[i] && res.faceBlendshapes[i].categories) || [];
    const bs = {}; cats.forEach((c) => { bs[c.categoryName] = c.score; });
    return { box: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, bs, lm, ...headAngles(res.facialTransformationMatrixes && res.facialTransformationMatrixes[i]) };
  });
}
