// Gets one photo ready to become a world. bin/photo runs it.
//   photo <picture> <world's folder> <depth model or ->
// Turns it upright and leaves out what a camera writes into its files (place, time, phone). Writes original.jpg (full size), reference.jpg
// (4096 pixels at most), print.jpg (for the gallery) and depth.png, and prints its size and the colour of its light.
import CoreImage
import CoreML
import Foundation
import ImageIO
import Vision

func stop(_ why: String) -> Never { FileHandle.standardError.write(Data((why + "\n").utf8)); exit(1) }
let a = CommandLine.arguments
guard a.count == 4 else { stop("photo <picture> <folder> <depth model or ->") }
let folder = URL(filePath: a[2]), srgb = CGColorSpace(name: CGColorSpace.sRGB)!, context = CIContext(options: [.workingColorSpace: srgb])
guard var photo = CIImage(contentsOf: URL(filePath: a[1]), options: [.applyOrientationProperty: true]) else { stop("This file isn't a picture that can be opened.") }
photo = photo.transformed(by: .init(translationX: -photo.extent.minX, y: -photo.extent.minY)).settingProperties([:])
let long = max(photo.extent.width, photo.extent.height), short = min(photo.extent.width, photo.extent.height)
let size = "\(Int(photo.extent.width)) by \(Int(photo.extent.height)) pixels"          // home.js says the same two things when the photo is picked
guard short >= 400 else { stop("This photo is too small, \(size). It needs at least 400 on its shorter side.") }
guard long / short <= 3 else { stop("This photo is too long and narrow, \(size). Crop it to at most three times as long as it is wide.") }

func sized(_ most: CGFloat) -> CIImage {
  guard long > most else { return photo }
  let to = photo.applyingFilter("CILanczosScaleTransform", parameters: ["inputScale": most / long, "inputAspectRatio": 1])
  return to.cropped(to: CGRect(x: 0, y: 0, width: (photo.extent.width * most / long).rounded(.down), height: (photo.extent.height * most / long).rounded(.down)))
}
func save(_ picture: CIImage, _ name: String, _ quality: Double) {
  do { try context.writeJPEGRepresentation(of: picture, to: folder.appending(path: name), colorSpace: srgb, options: [CIImageRepresentationOption(rawValue: kCGImageDestinationLossyCompressionQuality as String): quality]) } catch { stop("Couldn't save \(name): \(error.localizedDescription)") }
}
let reference = sized(4096)
save(sized(8192), "original.jpg", 0.95); save(reference, "reference.jpg", 0.94); save(sized(1800), "print.jpg", 0.86)

// the colour of its light: the brighter half of the picture, by how much colour it has
let tiny = sized(64), w = Int(tiny.extent.width), h = Int(tiny.extent.height); var dots = [UInt8](repeating: 0, count: w * h * 4)
context.render(tiny, toBitmap: &dots, rowBytes: w * 4, bounds: CGRect(x: 0, y: 0, width: w, height: h), format: .RGBA8, colorSpace: srgb)
var all: [(l: Double, r: Double, g: Double, b: Double)] = []
for i in 0..<(w * h) { let r = Double(dots[i * 4]), g = Double(dots[i * 4 + 1]), b = Double(dots[i * 4 + 2]); all.append((r * 0.3 + g * 0.59 + b * 0.11, r, g, b)) }
all.sort { $0.l > $1.l }
var sum = (0.0, 0.0, 0.0, 0.0)
for p in all[(all.count / 20)..<max(all.count / 2, all.count / 20 + 1)] { let k = 0.05 + (max(p.r, p.g, p.b) - min(p.r, p.g, p.b)) / 255; sum = (sum.0 + p.r * k, sum.1 + p.g * k, sum.2 + p.b * k, sum.3 + k) }
let light = String(format: "#%02x%02x%02x", Int(sum.0 / sum.3), Int(sum.1 / sum.3), Int(sum.2 / sum.3))

// how near things are, if the model is here. A world can be built without it
if a[3] != "-" {
  do {
    let model = try VNCoreMLModel(for: MLModel(contentsOf: try await MLModel.compileModel(at: URL(filePath: a[3])))), ask = VNCoreMLRequest(model: model); ask.imageCropAndScaleOption = .scaleFill
    try VNImageRequestHandler(ciImage: reference).perform([ask])
    if let near = (ask.results?.first as? VNPixelBufferObservation)?.pixelBuffer {
      CVPixelBufferLockBaseAddress(near, .readOnly); let W = CVPixelBufferGetWidth(near), H = CVPixelBufferGetHeight(near), row = CVPixelBufferGetBytesPerRow(near), at = CVPixelBufferGetBaseAddress(near)!
      var v = [Float](); for y in 0..<H { let line = (at + y * row).assumingMemoryBound(to: Float16.self); for x in 0..<W { v.append(Float(line[x])) } }
      let low = v.min()!, high = max(v.max()!, low + 1e-6), grey = Data(v.map { UInt8(255 * ($0 - low) / (high - low)) }), k = 1024 / max(reference.extent.width, reference.extent.height)
      let map = CIImage(bitmapData: grey, bytesPerRow: W, size: CGSize(width: W, height: H), format: .L8, colorSpace: CGColorSpace(name: CGColorSpace.linearGray))
        .transformed(by: .init(scaleX: reference.extent.width * k / CGFloat(W), y: reference.extent.height * k / CGFloat(H)))
      try context.writePNGRepresentation(of: map, to: folder.appending(path: "depth.png"), format: .L8, colorSpace: CGColorSpace(name: CGColorSpace.linearGray)!)
    }
  } catch { FileHandle.standardError.write(Data("No depth picture: \(error.localizedDescription)\n".utf8)) }
}
print("{\"width\":\(Int(reference.extent.width)),\"height\":\(Int(reference.extent.height)),\"light\":\"\(light)\"}")
