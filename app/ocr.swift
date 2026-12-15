import AppKit
import Foundation
import Vision

let args = CommandLine.arguments
if args.count < 2 {
    fputs("usage: ocr image\n", stderr)
    exit(1)
}

let url = URL(fileURLWithPath: args[1])
guard let image = NSImage(contentsOf: url) else {
    fputs("unreadable image\n", stderr)
    exit(2)
}

// TIFF bakes in the iPhone EXIF rotation. cgImage(forProposedRect:) does not.
guard let tiff = image.tiffRepresentation,
      let rep = NSBitmapImageRep(data: tiff),
      let cg = rep.cgImage else {
    fputs("no bitmap\n", stderr)
    exit(2)
}

let request = VNRecognizeTextRequest()
request.recognitionLevel = .accurate
request.usesLanguageCorrection = true
request.recognitionLanguages = ["en-US"]

let handler = VNImageRequestHandler(cgImage: cg, options: [:])
try handler.perform([request])

var tokens: [[String: Any]] = []
for observation in request.results ?? [] {
    guard let candidate = observation.topCandidates(1).first else { continue }
    let box = observation.boundingBox
    tokens.append([
        "text": candidate.string,
        "conf": Double(candidate.confidence),
        "x": Double(box.minX),
        "y": Double(1 - box.maxY),
        "w": Double(box.width),
        "h": Double(box.height),
    ])
}

let payload: [String: Any] = [
    "width": cg.width,
    "height": cg.height,
    "tokens": tokens,
]
let data = try JSONSerialization.data(withJSONObject: payload)
FileHandle.standardOutput.write(data)
