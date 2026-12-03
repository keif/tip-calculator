import XCTest
@testable import TipCalculatorWatch

/// Mirrors the table in TESTCASES.md row for row, as does the Jest suite in
/// src/utils/__tests__/calculateTip.test.ts. Add or change a row there first.
final class TipCalculatorTests: XCTestCase {
    private struct Case {
        let row: Int
        let bill: Double
        let tipPercent: Double
        let target: RoundingTarget
        let mode: RoundingMode
        let expectedTip: Double
        let expectedTotal: Double
    }

    private let cases: [Case] = [
        Case(row: 1, bill: 40.00, tipPercent: 20, target: .tip, mode: .none, expectedTip: 8.00, expectedTotal: 48.00),
        Case(row: 2, bill: 40.00, tipPercent: 18, target: .tip, mode: .none, expectedTip: 7.20, expectedTotal: 47.20),
        Case(row: 3, bill: 40.00, tipPercent: 18, target: .tip, mode: .up, expectedTip: 8.00, expectedTotal: 48.00),
        Case(row: 4, bill: 40.00, tipPercent: 18, target: .tip, mode: .down, expectedTip: 7.00, expectedTotal: 47.00),
        Case(row: 5, bill: 40.00, tipPercent: 18, target: .tip, mode: .standard, expectedTip: 7.00, expectedTotal: 47.00),
        Case(row: 6, bill: 40.00, tipPercent: 19, target: .tip, mode: .standard, expectedTip: 8.00, expectedTotal: 48.00),
        Case(row: 7, bill: 42.75, tipPercent: 20, target: .total, mode: .none, expectedTip: 8.55, expectedTotal: 51.30),
        Case(row: 8, bill: 42.75, tipPercent: 20, target: .total, mode: .up, expectedTip: 9.25, expectedTotal: 52.00),
        Case(row: 9, bill: 42.75, tipPercent: 20, target: .total, mode: .down, expectedTip: 8.25, expectedTotal: 51.00),
        Case(row: 10, bill: 42.75, tipPercent: 20, target: .total, mode: .standard, expectedTip: 8.25, expectedTotal: 51.00),
        Case(row: 11, bill: 50.40, tipPercent: 0, target: .total, mode: .up, expectedTip: 0.00, expectedTotal: 50.40),
        Case(row: 12, bill: 5.90, tipPercent: 1, target: .total, mode: .down, expectedTip: 0.00, expectedTotal: 5.90),
        Case(row: 13, bill: 100.00, tipPercent: 0, target: .tip, mode: .up, expectedTip: 0.00, expectedTotal: 100.00),
        // Row 14 is an empty bill. The watch keypad builds the bill from integer
        // cents, so "empty" reaches the model as 0 rather than as a string.
        Case(row: 14, bill: 0, tipPercent: 20, target: .tip, mode: .none, expectedTip: 0.00, expectedTotal: 0.00),
    ]

    /// 40 * 0.18 is 7.200000000000001 in binary floating point; see TESTCASES.md.
    private let accuracy = 1e-9

    private func calculator(bill: Double, tipPercent: Double, target: RoundingTarget, mode: RoundingMode) -> TipCalculator {
        let calc = TipCalculator()
        calc.billAmount = bill
        calc.tipPercentage = tipPercent
        calc.roundingTarget = target
        calc.roundingMode = mode
        return calc
    }

    func testTestCasesTable() {
        for c in cases {
            let calc = calculator(bill: c.bill, tipPercent: c.tipPercent, target: c.target, mode: c.mode)
            XCTAssertEqual(calc.tipAmount, c.expectedTip, accuracy: accuracy, "row \(c.row) tip")
            XCTAssertEqual(calc.totalAmount, c.expectedTotal, accuracy: accuracy, "row \(c.row) total")
        }
    }

    func testTipNeverNegativeAndTotalIsBillPlusTip() {
        for target in RoundingTarget.allCases {
            for mode in RoundingMode.allCases {
                for bill in [0.01, 0.99, 5.90, 19.99, 123.45] {
                    for pct in [0.0, 1, 15, 18, 22, 50] {
                        let calc = calculator(bill: bill, tipPercent: pct, target: target, mode: mode)
                        let label = "\(target)/\(mode) bill \(bill) @ \(pct)%"
                        XCTAssertGreaterThanOrEqual(calc.tipAmount, 0, label)
                        XCTAssertEqual(calc.totalAmount, bill + calc.tipAmount, accuracy: accuracy, label)
                    }
                }
            }
        }
    }
}
