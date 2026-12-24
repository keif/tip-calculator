import ExpoModulesCore
import ImageIO
import Vision

/// Reads the text off a receipt photo with Apple Vision. Everything runs on
/// the device; the photo never leaves it.
public class ReceiptOcrModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ReceiptOcr")

    // AsyncFunction bodies run off the main thread, so the synchronous
    // Vision request below doesn't block the UI.
    AsyncFunction("recognizeText") { (uri: URL) throws -> [[String: Any]] in
      guard let source = CGImageSourceCreateWithURL(uri as CFURL, nil),
            let image = CGImageSourceCreateImageAtIndex(source, 0, nil) else {
        throw Exception(name: "ERR_RECEIPT_IMAGE", description: "Couldn't open the photo.")
      }
      // The image picker hands over a copy in the app's caches; drop it once
      // read so receipts don't pile up on the phone. Never touch other files.
      defer {
        if let caches = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask).first,
           uri.standardizedFileURL.path.hasPrefix(caches.standardizedFileURL.path + "/") {
          try? FileManager.default.removeItem(at: uri)
        }
      }
      // Camera photos are stored sideways with an EXIF orientation; pass it on
      // so Vision reads the text upright and the boxes come back upright too.
      let properties = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any]
      let orientation = (properties?[kCGImagePropertyOrientation] as? UInt32)
        .flatMap(CGImagePropertyOrientation.init(rawValue:)) ?? .up

      let request = VNRecognizeTextRequest()
      request.recognitionLevel = .accurate
      try VNImageRequestHandler(cgImage: image, orientation: orientation).perform([request])

      return (request.results ?? []).compactMap { observation in
        guard let candidate = observation.topCandidates(1).first else { return nil }
        // Vision's box is normalised with the origin bottom-left; flip to top-left.
        let box = observation.boundingBox
        return [
          "text": candidate.string,
          "x": box.minX,
          "y": 1 - box.maxY,
          "width": box.width,
          "height": box.height,
        ]
      }
    }
  }
}
