import SwiftUI

/// The gold coin from the phone app. The Digital Crown turns it (see
/// ResultsView); this view only draws the current state.
struct CoinDial: View {
    let percent: Double
    let total: Double
    let tip: Double

    static let range: ClosedRange<Double> = 0...30

    /// Where a percentage sits on the rim, matching the phone: 0 is straight
    /// up, clockwise positive, 10 degrees per 1%.
    static func angle(for percent: Double) -> Double {
        (percent - (range.lowerBound + range.upperBound) / 2) * 10
    }

    var body: some View {
        GeometryReader { geometry in
            let size = min(geometry.size.width, geometry.size.height)

            ZStack {
                ForEach(Int(Self.range.lowerBound)...Int(Self.range.upperBound), id: \.self) { tick in
                    let major = tick % 5 == 0
                    VStack {
                        Capsule()
                            .fill(Double(tick) <= percent ? Theme.gold : Theme.outline)
                            .frame(width: 2, height: major ? size * 0.05 : size * 0.03)
                            .padding(.top, major ? 0 : size * 0.01)
                        Spacer()
                    }
                    .rotationEffect(.degrees(Self.angle(for: Double(tick))))
                }

                Circle()
                    .fill(LinearGradient(colors: [Theme.gold, Theme.goldDeep], startPoint: .top, endPoint: .bottom))
                    .padding(size * 0.09)

                Circle()
                    .stroke(Theme.engraving, lineWidth: 1.5)
                    .padding(size * 0.18)

                VStack {
                    Circle()
                        .fill(Theme.ink)
                        .frame(width: size * 0.06, height: size * 0.06)
                        .padding(.top, size * 0.11)
                    Spacer()
                }
                .rotationEffect(.degrees(Self.angle(for: percent)))

                VStack(spacing: 0) {
                    Text("Total")
                        .font(Theme.font(size * 0.075))
                    Text("$\(total, specifier: "%.2f")")
                        .font(Theme.font(size * 0.2, .bold))
                        .minimumScaleFactor(0.4)
                        .lineLimit(1)
                    Text("\(Int(percent))% tip")
                        .font(Theme.font(size * 0.09))
                    Text("$\(tip, specifier: "%.2f")")
                        .font(Theme.font(size * 0.075))
                        .minimumScaleFactor(0.5)
                        .lineLimit(1)
                }
                .foregroundStyle(Theme.ink)
                .padding(.horizontal, size * 0.22)
            }
            .frame(width: size, height: size)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .aspectRatio(1, contentMode: .fit)
    }
}

#Preview {
    CoinDial(percent: 20, total: 77.76, tip: 12.96)
        .background(Theme.background)
}
