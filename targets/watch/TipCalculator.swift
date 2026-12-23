import Foundation

enum RoundingMode: String, CaseIterable {
    case none = "None"
    case up = "Up"
    case down = "Down"
    case standard = "Nearest"
}

enum RoundingTarget: String, CaseIterable {
    case tip = "Just the tip"
    case total = "The total"
    case person = "Each share"
}

/// Formats amounts in the region's currency, always with two decimals because
/// the calculation works in cents. Matches src/utils/money.ts on the phone.
enum Money {
    static func format(_ amount: Double, locale: Locale = .current) -> String {
        let code = locale.currency?.identifier ?? "USD"
        // Anything that rounds to 0.00 shows as 0, never "-$0.00".
        let value = abs(amount) < 0.005 ? 0 : amount
        return value.formatted(.currency(code: code).precision(.fractionLength(2)).locale(locale))
    }
}

/// What the tip percentage applies to: the bill alone, or the bill plus tax & fees.
enum TipBase: String, CaseIterable {
    case beforeTax = "Before tax"
    case afterTax = "After tax"
}

/// Tip model for the watch. Must stay in sync with src/utils/calculateTip.ts;
/// TESTCASES.md is the contract both implement.
class TipCalculator: ObservableObject {
    static let peopleRange = 1...20

    @Published var billAmount: Double = 0
    /// Tax & fees: owed, and tipped on only after tax (TESTCASES.md rows 26–37). There's no
    /// keypad entry for it; it only arrives with a receipt scanned on the phone.
    @Published var taxAmount: Double = 0
    @Published var tipPercentage: Double = 20
    // Remembered between launches. Saved by case name, so relabelling a
    // choice doesn't lose it.
    @Published var roundingMode: RoundingMode = .none {
        didSet { defaults.set("\(roundingMode)", forKey: Self.modeKey) }
    }
    @Published var roundingTarget: RoundingTarget = .tip {
        didSet { defaults.set("\(roundingTarget)", forKey: Self.targetKey) }
    }
    @Published var tipBase: TipBase = .beforeTax {
        didSet { defaults.set("\(tipBase)", forKey: Self.tipBaseKey) }
    }
    @Published var people: Int = 1

    private static let modeKey = "roundingMode"
    private static let targetKey = "roundingTarget"
    private static let tipBaseKey = "tipBase"
    private let defaults: UserDefaults

    init(defaults: UserDefaults = .standard) {
        self.defaults = defaults
        let mode = defaults.string(forKey: Self.modeKey)
        let target = defaults.string(forKey: Self.targetKey)
        roundingMode = RoundingMode.allCases.first { "\($0)" == mode } ?? .none
        roundingTarget = RoundingTarget.allCases.first { "\($0)" == target } ?? .tip
        let base = defaults.string(forKey: Self.tipBaseKey)
        tipBase = TipBase.allCases.first { "\($0)" == base } ?? .beforeTax
    }

    var tipAmount: Double { result.tip }
    var totalAmount: Double { result.total }
    /// What each person pays: total / people, rounded up to the cent.
    var perPersonAmount: Double { result.perPerson }

    private var result: (tip: Double, total: Double, perPerson: Double) {
        let bill = billAmount
        let tax = max(0, taxAmount)
        let rawTip = (tipBase == .afterTax ? bill + tax : bill) * (tipPercentage / 100)
        // What's owed before the tip; every clamp below keeps the total at or above it.
        let base = bill + tax
        // Fewer than 1 person would divide by zero; treat it as 1.
        let headcount = Double(max(1, people))

        // Don't apply rounding if tip is 0
        let mode = tipPercentage == 0 ? .none : roundingMode

        let total: Double
        switch roundingTarget {
        case .tip:
            let tip = applyRounding(rawTip, mode: mode)
            return (tip, base + tip, ceilToCent((base + tip) / headcount))
        case .total:
            // Never round below what's owed (tip can't be negative)
            total = max(base, applyRounding(base + rawTip, mode: mode))
        case .person:
            // Round each share, never below that person's share of what's owed.
            // (base / n) * n can land a hair under base, so clamp the total too.
            let share = max(base / headcount, applyRounding((base + rawTip) / headcount, mode: mode))
            total = max(base, share * headcount)
        }

        return (total - base, total, ceilToCent(total / headcount))
    }

    private func applyRounding(_ value: Double, mode: RoundingMode) -> Double {
        switch mode {
        case .none:
            return value
        case .up:
            return ceil(value)
        case .down:
            return floor(value)
        case .standard:
            return round(value)
        }
    }

    /// Rounds up to the next cent. The epsilon absorbs float noise such as
    /// 2.95 * 100 == 295.00000000000006, which a bare ceil would make 2.96.
    /// Clamped at 0 so a zero total doesn't format as "-0.00". Note Swift's
    /// max(0, -0.0) returns -0.0 (unlike JS Math.max), hence the explicit check.
    private func ceilToCent(_ value: Double) -> Double {
        let cents = ceil(value * 100 - 1e-6)
        return cents <= 0 ? 0 : cents / 100
    }
}
