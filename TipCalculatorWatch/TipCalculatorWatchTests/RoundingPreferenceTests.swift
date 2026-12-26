import XCTest
@testable import TipCalculatorWatch

/// The watch remembers its rounding choice between launches.
final class RoundingPreferenceTests: XCTestCase {
    private var defaults: UserDefaults!
    private let suite = "RoundingPreferenceTests"

    override func setUp() {
        defaults = UserDefaults(suiteName: suite)
        defaults.removePersistentDomain(forName: suite)
    }

    override func tearDown() {
        defaults.removePersistentDomain(forName: suite)
    }

    func testStartsAtNoneAndJustTheTip() {
        let calculator = TipCalculator(defaults: defaults)
        XCTAssertEqual(calculator.roundingMode, .none)
        XCTAssertEqual(calculator.roundingTarget, .tip)
        XCTAssertEqual(calculator.tipBase, .beforeTax)
    }

    func testRemembersTheLastChoice() {
        let first = TipCalculator(defaults: defaults)
        first.roundingMode = .up
        first.roundingTarget = .person
        first.tipBase = .afterTax

        let next = TipCalculator(defaults: defaults)
        XCTAssertEqual(next.roundingMode, .up)
        XCTAssertEqual(next.roundingTarget, .person)
        XCTAssertEqual(next.tipBase, .afterTax)
    }

    func testUnknownTipOnChoiceTipsBeforeTax() {
        for value in ["sideways", "", "After tax"] {
            defaults.set(value, forKey: "tipBase")
            XCTAssertEqual(TipCalculator(defaults: defaults).tipBase, .beforeTax, value)
        }
    }

    func testIgnoresUnknownOrDamagedValues() {
        for (mode, target) in [("sideways", "everything"), ("", ""), ("Up", "Each share")] {
            defaults.set(mode, forKey: "roundingMode")
            defaults.set(target, forKey: "roundingTarget")
            let calculator = TipCalculator(defaults: defaults)
            XCTAssertEqual(calculator.roundingMode, .none, mode)
            XCTAssertEqual(calculator.roundingTarget, .tip, target)
        }
        defaults.set(42, forKey: "roundingMode")
        XCTAssertEqual(TipCalculator(defaults: defaults).roundingMode, .none)
    }
}
