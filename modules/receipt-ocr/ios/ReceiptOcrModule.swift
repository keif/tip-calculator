import ExpoModulesCore
import ImageIO
import UniformTypeIdentifiers
import Vision

/// Reads the text off a receipt photo with Apple Vision, and saves a smaller
/// copy when the user keeps receipts. Everything runs on the device; the photo
/// never leaves it.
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

    // Writes a JPEG no larger than 2,000 pixels on its long side: readable, but
    // a fraction of a camera photo. Re-encoding turns it upright and leaves out
    // the original's metadata, including where it was taken.
    AsyncFunction("savePhoto") { (from: URL, to: URL) throws in
      let options: [CFString: Any] = [
        kCGImageSourceCreateThumbnailFromImageAlways: true,
        kCGImageSourceCreateThumbnailWithTransform: true,
        kCGImageSourceThumbnailMaxPixelSize: 2000,
      ]
      guard let source = CGImageSourceCreateWithURL(from as CFURL, nil),
            let image = CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary) else {
        throw Exception(name: "ERR_RECEIPT_IMAGE", description: "Couldn't open the photo.")
      }
      guard let destination = CGImageDestinationCreateWithURL(
        to as CFURL, UTType.jpeg.identifier as CFString, 1, nil
      ) else {
        throw Exception(name: "ERR_RECEIPT_SAVE", description: "Couldn't save the photo.")
      }
      let quality = [kCGImageDestinationLossyCompressionQuality: 0.7] as CFDictionary
      CGImageDestinationAddImage(destination, image, quality)
      guard CGImageDestinationFinalize(destination) else {
        throw Exception(name: "ERR_RECEIPT_SAVE", description: "Couldn't save the photo.")
      }
    }
  }
}
