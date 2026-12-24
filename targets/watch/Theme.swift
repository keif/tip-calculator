import SwiftUI

/// Colours and type shared with the phone app (src/constants/theme.ts). The
/// phone is ink on mint; the watch is mint on black, because watchOS always
/// draws the clock in white and it would vanish on mint.
enum Theme {
    static let background = Color.black
    static let surface = Color(hex: 0x1D2B24)
    static let tickOff = Color(hex: 0x2C5546)
    static let mint = Color(hex: 0x8FD3BC)
    static let coin = Color(hex: 0xFFC72C)
    /// Drawn and written on the coin.
    static let ink = Color(hex: 0x1D2B24)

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
