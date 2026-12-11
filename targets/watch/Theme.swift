import SwiftUI

/// Colours and type shared with the phone app; keep in sync with
/// src/constants/theme.ts.
enum Theme {
    static let background = Color(hex: 0x0E1116)
    static let surface = Color(hex: 0x1D232D)
    static let outline = Color(hex: 0x4B5565)
    static let muted = Color(hex: 0xAAB2BF)
    static let gold = Color(hex: 0xFFD46B)
    static let goldDeep = Color(hex: 0xF5A623)
    static let engraving = Color(hex: 0xC97A00)
    /// Text on gold.
    static let ink = Color(hex: 0x3B2600)

    /// Barlow Condensed, bundled in Fonts/ (SIL OFL) and listed under
    /// UIAppFonts in project.yml.
    enum Weight: String {
        case medium = "BarlowCondensed-Medium"
        case semibold = "BarlowCondensed-SemiBold"
        case bold = "BarlowCondensed-Bold"
    }

    static func font(_ size: CGFloat, _ weight: Weight = .semibold) -> Font {
        .custom(weight.rawValue, fixedSize: size)
    }
}

private extension Color {
    init(hex: UInt32) {
        self.init(
            red: Double((hex >> 16) & 0xFF) / 255,
            green: Double((hex >> 8) & 0xFF) / 255,
            blue: Double(hex & 0xFF) / 255
        )
    }
}
