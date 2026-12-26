import XCTest
@testable import TipCalculatorWatch

/// Mirrors the table in TESTCASES.md row for row, as does the Jest suite in
/// src/utils/__tests__/calculateTip.test.ts. Add or change a row there first.
final class TipCalculatorTests: XCTestCase {
    private struct Case {
        let row: Int
        let bill: Double
        let tipPercent: Double
        let people: Int
        let target: RoundingTarget
        let mode: RoundingMode
        let tip: Double
        let total: Double
        let each: Double
        var tax: Double = 0
        var tipBase: TipBase = .beforeTax
    }

    private let cases: [Case] = [
        Case(row: 1, bill: 40.00, tipPercent: 20, people: 1, target: .tip, mode: .none, tip: 8.00, total: 48.00, each: 48.00),
        Case(row: 2, bill: 40.00, tipPercent: 18, people: 1, target: .tip, mode: .none, tip: 7.20, total: 47.20, each: 47.20),
        Case(row: 3, bill: 40.00, tipPercent: 18, people: 1, target: .tip, mode: .up, tip: 8.00, total: 48.00, each: 48.00),
        Case(row: 4, bill: 40.00, tipPercent: 18, people: 1, target: .tip, mode: .down, tip: 7.00, total: 47.00, each: 47.00),
        Case(row: 5, bill: 40.00, tipPercent: 18, people: 1, target: .tip, mode: .standard, tip: 7.00, total: 47.00, each: 47.00),
        Case(row: 6, bill: 40.00, tipPercent: 19, people: 1, target: .tip, mode: .standard, tip: 8.00, total: 48.00, each: 48.00),
        Case(row: 7, bill: 42.75, tipPercent: 20, people: 1, target: .total, mode: .none, tip: 8.55, total: 51.30, each: 51.30),
        Case(row: 8, bill: 42.75, tipPercent: 20, people: 1, target: .total, mode: .up, tip: 9.25, total: 52.00, each: 52.00),
        Case(row: 9, bill: 42.75, tipPercent: 20, people: 1, target: .total, mode: .down, tip: 8.25, total: 51.00, each: 51.00),
        Case(row: 10, bill: 42.75, tipPercent: 20, people: 1, target: .total, mode: .standard, tip: 8.25, total: 51.00, each: 51.00),
        Case(row: 11, bill: 50.40, tipPercent: 0, people: 1, target: .total, mode: .up, tip: 0.00, total: 50.40, each: 50.40),
        Case(row: 12, bill: 5.90, tipPercent: 1, people: 1, target: .total, mode: .down, tip: 0.00, total: 5.90, each: 5.90),
        Case(row: 13, bill: 100.00, tipPercent: 0, people: 1, target: .tip, mode: .up, tip: 0.00, total: 100.00, each: 100.00),
        // Rows 14 and 24 are an empty bill. The watch keypad builds the bill from
        // integer cents, so "empty" reaches the model as 0 rather than as a string.
        Case(row: 14, bill: 0, tipPercent: 20, people: 1, target: .tip, mode: .none, tip: 0.00, total: 0.00, each: 0.00),
        Case(row: 15, bill: 42.75, tipPercent: 20, people: 3, target: .total, mode: .none, tip: 8.55, total: 51.30, each: 17.10),
        Case(row: 16, bill: 42.75, tipPercent: 20, people: 3, target: .total, mode: .up, tip: 9.25, total: 52.00, each: 17.34),
        Case(row: 17, bill: 100.00, tipPercent: 18, people: 3, target: .tip, mode: .none, tip: 18.00, total: 118.00, each: 39.34),
        Case(row: 18, bill: 42.75, tipPercent: 20, people: 3, target: .person, mode: .up, tip: 11.25, total: 54.00, each: 18.00),
        Case(row: 19, bill: 42.75, tipPercent: 20, people: 3, target: .person, mode: .down, tip: 8.25, total: 51.00, each: 17.00),
        Case(row: 20, bill: 42.75, tipPercent: 20, people: 2, target: .person, mode: .standard, tip: 9.25, total: 52.00, each: 26.00),
        Case(row: 21, bill: 42.75, tipPercent: 20, people: 3, target: .person, mode: .none, tip: 8.55, total: 51.30, each: 17.10),
        Case(row: 22, bill: 5.90, tipPercent: 1, people: 2, target: .person, mode: .down, tip: 0.00, total: 5.90, each: 2.95),
        Case(row: 23, bill: 50.40, tipPercent: 0, people: 4, target: .person, mode: .up, tip: 0.00, total: 50.40, each: 12.60),
        Case(row: 24, bill: 0, tipPercent: 20, people: 3, target: .person, mode: .up, tip: 0.00, total: 0.00, each: 0.00),
        Case(row: 25, bill: 40.00, tipPercent: 20, people: 0, target: .tip, mode: .none, tip: 8.00, total: 48.00, each: 48.00),
        // Tax & fees: tipped on the bill alone, but owed in the total.
        Case(row: 26, bill: 40.00, tipPercent: 20, people: 1, target: .tip, mode: .none, tip: 8.00, total: 51.20, each: 51.20, tax: 3.20),
        Case(row: 27, bill: 42.75, tipPercent: 20, people: 1, target: .total, mode: .up, tip: 8.72, total: 55.00, each: 55.00, tax: 3.53),
        Case(row: 28, bill: 42.75, tipPercent: 20, people: 3, target: .person, mode: .up, tip: 10.72, total: 57.00, each: 19.00, tax: 3.53),
        Case(row: 29, bill: 50.40, tipPercent: 0, people: 1, target: .total, mode: .up, tip: 0.00, total: 54.40, each: 54.40, tax: 4.00),
        Case(row: 30, bill: 5.90, tipPercent: 1, people: 1, target: .total, mode: .down, tip: 0.00, total: 6.40, each: 6.40, tax: 0.50),
        Case(row: 31, bill: 100.00, tipPercent: 18, people: 3, target: .tip, mode: .none, tip: 18.00, total: 126.25, each: 42.09, tax: 8.25),
        Case(row: 32, bill: 5.90, tipPercent: 1, people: 2, target: .person, mode: .down, tip: 0.00, total: 6.40, each: 3.20, tax: 0.50),
        // Tip on: after tax, so the tip covers bill + tax.
        Case(row: 33, bill: 40.00, tipPercent: 20, people: 1, target: .tip, mode: .none, tip: 8.64, total: 51.84, each: 51.84, tax: 3.20, tipBase: .afterTax),
        Case(row: 34, bill: 42.75, tipPercent: 20, people: 1, target: .total, mode: .up, tip: 9.72, total: 56.00, each: 56.00, tax: 3.53, tipBase: .afterTax),
        Case(row: 35, bill: 42.75, tipPercent: 20, people: 3, target: .person, mode: .down, tip: 7.72, total: 54.00, each: 18.00, tax: 3.53, tipBase: .afterTax),
        Case(row: 36, bill: 100.00, tipPercent: 18, people: 3, target: .tip, mode: .none, tip: 19.485, total: 127.735, each: 42.58, tax: 8.25, tipBase: .afterTax),
        Case(row: 37, bill: 40.00, tipPercent: 20, people: 1, target: .tip, mode: .none, tip: 8.00, total: 48.00, each: 48.00, tax: 0, tipBase: .afterTax),
    ]

    /// 40 * 0.18 is 7.200000000000001 in binary floating point; see TESTCASES.md.
    private let accuracy = 1e-9

    private func calculator(bill: Double, tax: Double = 0, tipPercent: Double, people: Int = 1,
                            target: RoundingTarget, mode: RoundingMode, tipBase: TipBase = .beforeTax) -> TipCalculator {
        // Its own store, so setting rounding here doesn't change what the watch app remembers.
        let calc = TipCalculator(defaults: UserDefaults(suiteName: "TipCalculatorTests")!)
        calc.billAmount = bill
        calc.taxAmount = tax
        calc.tipPercentage = tipPercent
        calc.people = people
        calc.roundingTarget = target
        calc.roundingMode = mode
        calc.tipBase = tipBase
        return calc
    }

    func testTestCasesTable() {
        XCTAssertEqual(cases.count, 37, "keep in step with TESTCASES.md")
        for c in cases {
            let calc = calculator(bill: c.bill, tax: c.tax, tipPercent: c.tipPercent, people: c.people, target: c.target, mode: c.mode, tipBase: c.tipBase)
            XCTAssertEqual(calc.tipAmount, c.tip, accuracy: accuracy, "row \(c.row) tip")
            XCTAssertEqual(calc.totalAmount, c.total, accuracy: accuracy, "row \(c.row) total")
            XCTAssertEqual(calc.perPersonAmount, c.each, accuracy: accuracy, "row \(c.row) each")
        }
    }

    func testInvariantsForEveryBillTipAndHeadcount() {
        for target in RoundingTarget.allCases {
            for mode in RoundingMode.allCases {
                for bill in [0.01, 0.99, 5.90, 19.99, 123.45] {
                    for tax in [0.0, 0.37, 8.25] {
                        for pct in [0.0, 1, 15, 18, 22, 50] {
                            for people in [1, 2, 3, 7, 20] {
                                let calc = calculator(bill: bill, tax: tax, tipPercent: pct, people: people, target: target, mode: mode)
                                let label = "\(target)/\(mode) bill \(bill) + tax \(tax) @ \(pct)% ÷ \(people)"
                                // Tip is never negative, and total = bill + tax + tip.
                                XCTAssertGreaterThanOrEqual(calc.tipAmount, 0, label)
                                XCTAssertEqual(calc.totalAmount, bill + tax + calc.tipAmount, accuracy: accuracy, label)
                                // Each pays is a whole number of cents...
                                let cents = calc.perPersonAmount * 100
                                XCTAssertEqual(cents, cents.rounded(), accuracy: 1e-6, label)
                                // ...covers the total, and overpays by less than one cent per person.
                                let collected = calc.perPersonAmount * Double(people)
                                XCTAssertGreaterThanOrEqual(collected, calc.totalAmount - accuracy, label)
                                XCTAssertLessThan(collected - calc.totalAmount, Double(people) * 0.01, label)
                            }
                        }
                    }
                }
            }
        }
    }

    func testNegativeHeadcountIsTreatedAsOne() {
        let negative = calculator(bill: 40, tipPercent: 20, people: -3, target: .person, mode: .up)
        let one = calculator(bill: 40, tipPercent: 20, people: 1, target: .person, mode: .up)
        XCTAssertEqual(negative.totalAmount, one.totalAmount)
        XCTAssertEqual(negative.perPersonAmount, one.perPersonAmount)
    }

    func testZeroTotalIsNotNegativeZero() {
        let calc = calculator(bill: 0, tipPercent: 20, people: 3, target: .person, mode: .up)
        XCTAssertEqual(String(format: "%.2f", calc.perPersonAmount), "0.00")
        XCTAssertEqual(String(format: "%.2f", calc.tipAmount), "0.00")
    }

    /// Same rim positions and expressions as src/utils/dial.ts.
    func testCoinMatchesThePhone() {
        XCTAssertEqual(CoinDial.angle(for: 0), -37.5)
        XCTAssertEqual(CoinDial.angle(for: 15), 0)
        XCTAssertEqual(CoinDial.angle(for: 20), 12.5)
        XCTAssertEqual(CoinDial.angle(for: 30), 37.5)

        XCTAssertEqual(CoinDial.eyelid(for: 0), 0.62, accuracy: 1e-9)
        XCTAssertEqual(CoinDial.eyelid(for: 20), 0.344, accuracy: 1e-3)
        XCTAssertEqual(CoinDial.eyelid(for: 30), 0)

        XCTAssertEqual(CoinDial.gaze(for: 0), -1)
        XCTAssertEqual(CoinDial.gaze(for: 15), 0)
        XCTAssertEqual(CoinDial.gaze(for: 20), 1)
        XCTAssertEqual(CoinDial.gaze(for: 30), 1)
    }
}
