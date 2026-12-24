"""Blur every face (and optional logo areas) in a trimmed ORIGINAL clip, drop the sound, write 720p H.264.

  ~/.venvs/cvbody/bin/python blur.py <orig.mp4> <ID> <dir> [--logo x,y,w,h,t0,t1 …] [--keep-faces]

Face areas = Apple Vision boxes (faces.swift → <ID>.vision.json) ∪ heads from the saved Pose track (<ID>.pose.json)
∪ Face Landmarker boxes (<ID>.face.json, if any), padded and held ±0.5 s so a missed frame never shows a face.
--logo: extra boxes in 0..1 units, blurred between t0 and t1 seconds (or "pose:chest" to follow every worker's chest).
--keep-faces: faces stay visible (AI Feeling clips, workers' consent given); badges / logos are still blurred.
Writes <ID>.mp4 and the poster <ID>.jpg (from the blurred video). Nothing unblurred is written.
"""
import json, os, subprocess, sys, math
import cv2, numpy as np
src, cid, d = sys.argv[1], sys.argv[2], sys.argv[3]
args = sys.argv[4:]
logos, chest = [], False
for i, a in enumerate(args):
    if a == "--logo":
        for v in args[i + 1:]:
            if v.startswith("--"): break
            if v == "pose:chest": chest = True
            else: logos.append([float(x) for x in v.split(",")])
J = lambda n: json.load(open(f"{d}/{cid}.{n}.json")) if os.path.exists(f"{d}/{cid}.{n}.json") else None
keep = "--keep-faces" in args
vis, pose, face = J("vision"), J("pose"), J("face")
cap = cv2.VideoCapture(src)
W, H, fps = int(cap.get(3)), int(cap.get(4)), cap.get(5) or 30
n = int(cap.get(7))
boxes = [[] for _ in range(n)]
heads = [[] for _ in range(n)]  # --keep-faces: each visible face (x0, x1, chin y) — a badge / logo box never reaches above the chin
def add(t, b, pad):  # b = x,y,w,h in 0..1; hold ±0.5 s
    x, y, w, h = b; cx, cy = x + w / 2, y + h / 2; s = max(w * W, h * H) * pad
    r = (cx * W - s / 2, cy * H - s * 0.6, s, s * 1.15)
    for k in range(max(0, int((t - 0.5) * fps)), min(n, int((t + 0.5) * fps) + 1)): boxes[k].append(r)
if vis and not keep:
    for i, fb in enumerate(vis["frames"]):
        for b in fb: add(i / vis["fps"], b, 1.9)
if pose:
    for F in pose["frames"]:
        for lm in F["p"]:
            hp = [p for p in lm[:11] if p[3] > 0.2]
            if len(hp) < 2: continue
            cx, cy = sum(p[0] for p in hp) / len(hp), sum(p[1] for p in hp) / len(hp)
            sw = math.hypot((lm[11][0] - lm[12][0]) * W, (lm[11][1] - lm[12][1]) * H)
            ew = math.hypot((lm[7][0] - lm[8][0]) * W, (lm[7][1] - lm[8][1]) * H)
            nk = math.hypot((lm[0][0] - (lm[11][0] + lm[12][0]) / 2) * W, (lm[0][1] - (lm[11][1] + lm[12][1]) / 2) * H)
            s = max(ew * 2.4, sw * 0.75, nk * 1.1, 28)
            if not keep: add(F["t"], (cx - s / 2 / W, cy - s / 2 / H, s / W, s / H), 1.0)
            else:
                chin = (max(lm[9][1], lm[10][1]) + 0.9 * max(0.01, max(lm[9][1], lm[10][1]) - lm[0][1])) * H
                for k in range(max(0, int((F["t"] - 0.5) * fps)), min(n, int((F["t"] + 0.5) * fps) + 1)): heads[k].append((cx * W - s * 0.7, cx * W + s * 0.7, chin))
            if chest and min(lm[11][3], lm[12][3]) > 0.4:
                if min(lm[23][3], lm[24][3]) > 0.4:
                    xs = [lm[k][0] for k in (11, 12, 23, 24)]; ys = [lm[k][1] for k in (11, 12, 23, 24)]
                    x0, x1, y0 = min(xs), max(xs), min(ys[:2]); y1 = y0 + (max(ys[2:]) - y0) * 0.85
                else:  # hips hidden (behind a table): the chest from the shoulders alone, where a badge or logo hangs
                    x0, x1 = min(lm[11][0], lm[12][0]), max(lm[11][0], lm[12][0]); y0 = min(lm[11][1], lm[12][1])
                    y1 = y0 + (x1 - x0) * W / H * 1.3
                for k in range(max(0, int((F["t"] - 0.4) * fps)), min(n, int((F["t"] + 0.4) * fps) + 1)):
                    boxes[k].append((x0 * W - 6, y0 * H, (x1 - x0) * W + 12, (y1 - y0) * H))
if face and not keep:
    for F in face["frames"]:
        for f in F["f"]: add(F["t"], f["box"], 1.7)
for x, y, w, h, t0, t1 in logos:
    for k in range(max(0, int(t0 * fps)), min(n, int(t1 * fps) + 1)): boxes[k].append((x * W, y * H, w * W, h * H))
def merge(bs):  # boxes held ±0.5 s pile up (~30 per face): join overlapping ones into their union, so each area is blurred once
    out = []
    for b in sorted(bs, key=lambda b: -b[2] * b[3]):
        x0, y0, x1, y1 = b[0], b[1], b[0] + b[2], b[1] + b[3]
        for i, (a0, c0, a1, c1) in enumerate(out):
            if x0 < a1 and a0 < x1 and y0 < c1 and c0 < y1:
                out[i] = (min(a0, x0), min(c0, y0), max(a1, x1), max(c1, y1)); break
        else: out.append((x0, y0, x1, y1))
    return [(a, c, b - a, d - c) for a, c, b, d in out]
boxes = [merge(b) for b in boxes]
if keep:  # push a badge box down below any face it overlaps
    for k in range(n):
        out = []
        for (x, y, w, h) in boxes[k]:
            for (a0, a1, chin) in heads[k]:
                if x < a1 and a0 < x + w and y < chin < y + h: h -= chin - y; y = chin
            if h > 8: out.append((x, y, w, h))
        boxes[k] = out
ff = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(fps), "-i", "-",
                       "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "26", "-pix_fmt", "yuv420p", "-movflags", "+faststart", f"{d}/{cid}.mp4"], stdin=subprocess.PIPE)
hit = 0
for k in range(n):
    ok, img = cap.read()
    if not ok: break
    if boxes[k]: hit += 1
    for (x, y, w, h) in boxes[k]:
        x0, y0, x1, y1 = max(0, int(x)), max(0, int(y)), min(W, int(x + w)), min(H, int(y + h))
        if x1 - x0 < 4 or y1 - y0 < 4: continue
        roi = img[y0:y1, x0:x1]
        small = cv2.resize(roi, (max(1, (x1 - x0) // 10), max(1, (y1 - y0) // 10)), interpolation=cv2.INTER_AREA)
        bl = cv2.GaussianBlur(cv2.resize(small, (x1 - x0, y1 - y0), interpolation=cv2.INTER_LINEAR), (0, 0), max(3, (x1 - x0) / 8))
        m = np.zeros((y1 - y0, x1 - x0), np.float32); cv2.ellipse(m, ((x1 - x0) // 2, (y1 - y0) // 2), ((x1 - x0) // 2, (y1 - y0) // 2), 0, 0, 360, 1, -1)
        m = cv2.GaussianBlur(m, (0, 0), max(2, (x1 - x0) / 14))[..., None]
        img[y0:y1, x0:x1] = (bl * m + roi * (1 - m)).astype(np.uint8)
    ff.stdin.write(img.tobytes())
ff.stdin.close(); ff.wait()
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", "1", "-i", f"{d}/{cid}.mp4", "-frames:v", "1", "-vf", "scale=480:-2", "-q:v", "5", f"{d}/{cid}.jpg"])
print(cid, "frames", n, "with blur", hit, "size", os.path.getsize(f"{d}/{cid}.mp4") // 1024, "KB")
