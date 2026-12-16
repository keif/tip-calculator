import SwiftUI

/// The top of the coin from the phone app, sunk into the bottom of the screen.
/// The Digital Crown turns it (see ResultsView); this view only draws it.
struct CoinDial: View {
    let percent: Double

    static let range: ClosedRange<Double> = 0...30
    private static let middle = (range.lowerBound + range.upperBound) / 2

    // The next three match src/utils/dial.ts.

    /// Where a percentage sits on the rim: 0 is straight up, clockwise positive.
    static func angle(for percent: Double) -> Double {
        (percent - middle) * 2.5
    }

    /// How much of each eye the lid covers, 0 (wide open) to 1.
    static func eyelid(for percent: Double) -> Double {
        let share = percent / range.upperBound
        return 0.62 * (1 - share * share)
    }

    /// Which way the eyes look: -1 left, 0 straight at you, 1 right.
    static func gaze(for percent: Double) -> Double {
        min(1, max(-1, (percent - middle) / 5))
    }

    var body: some View {
        Canvas { context, size in
            let tickSpace = 14.0
            // Wide enough to run off both sides, like the phone.
            let radius = size.width * 0.6
            let center = CGPoint(x: size.width / 2, y: tickSpace + radius)

            func mark(_ degrees: Double, from inner: Double, to outer: Double, width: Double, _ color: Color, cap: CGLineCap = .butt) {
                let angle = degrees * .pi / 180
                var line = Path()
                line.move(to: CGPoint(x: center.x + inner * sin(angle), y: center.y - inner * cos(angle)))
                line.addLine(to: CGPoint(x: center.x + outer * sin(angle), y: center.y - outer * cos(angle)))
                context.stroke(line, with: .color(color), style: StrokeStyle(lineWidth: width, lineCap: cap))
            }

            func circle(_ x: Double, _ y: Double, _ r: Double) -> Path {
                Path(ellipseIn: CGRect(x: x - r, y: y - r, width: r * 2, height: r * 2))
            }

            for tick in stride(from: Self.range.lowerBound, through: Self.range.upperBound, by: 1) {
                let length = tick.truncatingRemainder(dividingBy: 5) == 0 ? 8.0 : 4.0
                mark(Self.angle(for: tick), from: radius + 5, to: radius + 5 + length, width: 2,
                     tick <= percent ? Theme.mint : Theme.tickOff, cap: .round)
            }

            context.fill(circle(center.x, center.y, radius), with: .color(Theme.coin))
            for reed in 0..<84 {
                mark(Double(reed) * 360 / 84 + Self.angle(for: percent), from: radius * 0.91, to: radius, width: 2.5, Theme.ink)
            }
            context.stroke(circle(center.x, center.y, radius * 0.84), with: .color(Theme.ink), lineWidth: 2.5)

            // Centred in the coin that's showing, so a squat coin keeps its face.
            let eye = min(radius * 0.17, (size.height - tickSpace - radius * 0.16) * 0.36)
            let eyeY = center.y - radius * 0.84 + (size.height - tickSpace - radius * 0.16) * 0.48
            for side in [-1.0, 1.0] {
                let x = center.x + side * eye * 1.25
                let lidY = eyeY - eye + Self.eyelid(for: percent) * eye * 2

                var open = context
                open.clip(to: Path(CGRect(x: x - eye, y: lidY, width: eye * 2, height: eye * 2)))
                open.fill(circle(x, eyeY, eye), with: .color(.white))
                open.fill(circle(x + Self.gaze(for: percent) * eye * 0.36, eyeY, eye / 2), with: .color(Theme.ink))

                var lid = Path()
                lid.move(to: CGPoint(x: x - eye * 1.08, y: lidY))
                lid.addLine(to: CGPoint(x: x + eye * 1.08, y: lidY))
                context.stroke(lid, with: .color(Theme.ink), style: StrokeStyle(lineWidth: eye * 0.24, lineCap: .round))
            }
        }
    }
}

#Preview {
    CoinDial(percent: 20)
        .background(Theme.background)
}
