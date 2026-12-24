"""CE v2 AI Standing / AI Feeling: measure an ORIGINAL (unblurred) floor clip with MediaPipe and save landmarks only.

  ~/.venvs/cvbody/bin/python analyse.py <original.mp4> <ID> <outdir> [--face]

Writes <ID>.pose.json (every clip) and, with --face, <ID>.face.json (Face Landmarker on head crops taken from Pose).
Same models and options as the page's engine (bodyEngine.js, same float16 models; MediaPipe 0.10.21 Python), 15 frames a second.
No images are written: only landmark numbers, which the page replays over the face-blurred video.
Models: ~/.cache/cvbody/pose_landmarker_full.task, face_landmarker.task (Google MediaPipe model storage, Apache 2.0).
"""
import json, math, os, sys
import cv2, numpy as np
import mediapipe as mp
from mediapipe.tasks.python import BaseOptions
from mediapipe.tasks.python import vision as V

FPS = 15
MODELS = os.path.expanduser("~/.cache/cvbody")
src, cid, out = sys.argv[1], sys.argv[2], sys.argv[3]
want_face = "--face" in sys.argv

pose = V.PoseLandmarker.create_from_options(V.PoseLandmarkerOptions(
    base_options=BaseOptions(model_asset_path=f"{MODELS}/pose_landmarker_full.task"), running_mode=V.RunningMode.VIDEO,
    num_poses=4, min_pose_detection_confidence=0.5, min_pose_presence_confidence=0.5, min_tracking_confidence=0.5))
face = V.FaceLandmarker.create_from_options(V.FaceLandmarkerOptions(
    base_options=BaseOptions(model_asset_path=f"{MODELS}/face_landmarker.task"), running_mode=V.RunningMode.IMAGE,
    num_faces=1, output_face_blendshapes=True, output_facial_transformation_matrixes=True,
    min_face_detection_confidence=0.4, min_face_presence_confidence=0.4)) if want_face else None

# drawing subset (eyes, lips, brows, oval), as the page draws a live face
C = V.FaceLandmarksConnections
SETS = [C.FACE_LANDMARKS_LEFT_EYE, C.FACE_LANDMARKS_RIGHT_EYE, C.FACE_LANDMARKS_LIPS, C.FACE_LANDMARKS_LEFT_EYEBROW, C.FACE_LANDMARKS_RIGHT_EYEBROW, C.FACE_LANDMARKS_FACE_OVAL]
KEEP, links = [], []
for s in SETS:
    for c in s:
        for k in (c.start, c.end):
            if k not in KEEP: KEEP.append(k)
        links.append([KEEP.index(c.start), KEEP.index(c.end)])

def angles(m):  # same as bodyEngine.headAngles (row-major 4x4 here)
    if m is None: return 0.0, 0.0
    R = lambda i, j: float(m[i][j])
    return math.degrees(math.atan2(R(2, 1), R(2, 2))), math.degrees(math.asin(-max(-1, min(1, R(2, 0)))))

r4 = lambda v: round(float(v), 4)
cap = cv2.VideoCapture(src)
W, H = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)), int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
vfps = cap.get(cv2.CAP_PROP_FPS) or 30
nfr = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
dur = round(nfr / vfps, 1)
pframes, fframes, fi, k = [], [], 0, 0
while True:
    ok, img = cap.read()
    if not ok: break
    t = fi / vfps; fi += 1
    if t + 1e-6 < k / FPS: continue
    tk = round(k / FPS, 3); k += 1
    rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    res = pose.detect_for_video(mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb), int(tk * 1000))
    people = [[[r4(p.x), r4(p.y), round(float(p.z), 3), round(float(p.visibility if p.visibility is not None else 1), 2)] for p in lm] for lm in (res.pose_landmarks or [])]
    pframes.append({"t": tk, "p": people})
    if not face: continue
    fs = []
    for lm in res.pose_landmarks or []:
        hp = [lm[i] for i in range(11) if (lm[i].visibility or 0) > 0.3]
        if len(hp) < 3: continue
        cx, cy = np.mean([p.x for p in hp]) * W, np.mean([p.y for p in hp]) * H
        span = max(abs(lm[7].x - lm[8].x) * W, abs(lm[11].x - lm[12].x) * W * 0.45, math.hypot((lm[0].x - (lm[11].x + lm[12].x) / 2) * W, (lm[0].y - (lm[11].y + lm[12].y) / 2) * H) * 0.8, 24)
        s = span * 2.2
        x0, y0 = int(max(0, cx - s / 2)), int(max(0, cy - s / 2)); x1, y1 = int(min(W, cx + s / 2)), int(min(H, cy + s / 2))
        if x1 - x0 < 16 or y1 - y0 < 16: continue
        crop = rgb[y0:y1, x0:x1]; sc = max(1, 256 / max(crop.shape[:2]))
        if sc > 1: crop = cv2.resize(crop, None, fx=sc, fy=sc, interpolation=cv2.INTER_CUBIC)
        fr = face.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(crop)))
        if not fr.face_landmarks: continue
        fl = fr.face_landmarks[0]
        pts = [((x0 + p.x * (x1 - x0)) / W, (y0 + p.y * (y1 - y0)) / H) for p in fl]
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        bs = {c.category_name: round(float(c.score), 3) for c in (fr.face_blendshapes[0] if fr.face_blendshapes else [])}
        pitch, yaw = angles(fr.facial_transformation_matrixes[0] if fr.facial_transformation_matrixes else None)
        lmo = []
        for i in KEEP: lmo += [r4(pts[i][0]), r4(pts[i][1])]
        fs.append({"box": [r4(min(xs)), r4(min(ys)), r4(max(xs) - min(xs)), r4(max(ys) - min(ys))], "bs": bs, "yaw": round(yaw, 1), "pitch": round(pitch, 1), "lm": lmo})
    fs.sort(key=lambda f: -f["box"][2] * f["box"][3])
    fframes.append({"t": tk, "f": fs[:3]})

base = {"v": 1, "clip": cid, "fps": FPS, "dur": dur, "w": W, "h": H}
json.dump({**base, "kind": "pose", "engine": "MediaPipe Pose Landmarker full 0.10.21 (Python)", "frames": pframes}, open(f"{out}/{cid}.pose.json", "w"), separators=(",", ":"))
if face:
    json.dump({**base, "kind": "face", "engine": "MediaPipe Face Landmarker 0.10.21 (Python) on head crops from Pose", "links": links, "frames": fframes}, open(f"{out}/{cid}.face.json", "w"), separators=(",", ":"))
print(cid, W, H, dur, "s", len(pframes), "frames", "people max", max((len(f["p"]) for f in pframes), default=0),
      "faces in", sum(1 for f in fframes if f["f"]) if face else "-")
