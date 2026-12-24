// Apple Vision face boxes for every frame of a clip (for blurring): swift faces.swift <in.mp4> <out.json>
// Writes {"fps":…, "w":…, "h":…, "frames":[[[x,y,w,h],…],…]} in 0..1 image units, top-left origin. No images kept.
import AVFoundation
import Vision
import Foundation
let a = CommandLine.arguments
let asset = AVURLAsset(url: URL(fileURLWithPath: a[1]))
let track = asset.tracks(withMediaType: .video)[0]
let reader = try! AVAssetReader(asset: asset)
let out = AVAssetReaderTrackOutput(track: track, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
reader.add(out); reader.startReading()
var frames: [[[Double]]] = []
let size = track.naturalSize.applying(track.preferredTransform)
while let sb = out.copyNextSampleBuffer() {
  guard let px = CMSampleBufferGetImageBuffer(sb) else { continue }
  let req = VNDetectFaceRectanglesRequest(); req.revision = VNDetectFaceRectanglesRequestRevision3
  let h = VNImageRequestHandler(cvPixelBuffer: px, options: [:])
  try? h.perform([req])
  let boxes = (req.results ?? []).map { f -> [Double] in let b = f.boundingBox; return [Double(b.minX), Double(1 - b.maxY), Double(b.width), Double(b.height)].map { ($0 * 10000).rounded() / 10000 } }
  frames.append(boxes)
}
let fps = track.nominalFrameRate
let o: [String: Any] = ["fps": fps, "w": abs(size.width), "h": abs(size.height), "frames": frames]
try! JSONSerialization.data(withJSONObject: o).write(to: URL(fileURLWithPath: a[2]))
print("frames", frames.count, "with a face", frames.filter { !$0.isEmpty }.count)
