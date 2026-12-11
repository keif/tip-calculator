import XCTest
@testable import TipCalculatorWatch

/// The payload modules/watch-sync sends from the phone. It crosses a process
/// boundary, so anything malformed must be dropped rather than shown.
final class ScannedReceiptTests: XCTestCase {
    func testReadsBillTaxAndTimestamp() {
        let receipt = ScannedReceipt(context: ["bill": 42.75, "tax": 3.53, "sentAt": 1_796_000_000.5])
        XCTAssertEqual(receipt?.bill, 42.75)
        XCTAssertEqual(receipt?.tax, 3.53)
        XCTAssertEqual(receipt?.sentAt, 1_796_000_000.5)
    }

    func testWholeNumbersBridgeFromNSNumber() {
        // JS sends 40, not 40.0; it arrives as an integer NSNumber.
        let receipt = ScannedReceipt(context: ["bill": NSNumber(value: 40), "tax": NSNumber(value: 0)])
        XCTAssertEqual(receipt?.bill, 40)
        XCTAssertEqual(receipt?.tax, 0)
    }

    func testRejectsAMissingOrUnusableBill() {
        let bad: [[String: Any]] = [
            [:],
            ["tax": 3.2],
            ["bill": NSNull()],
            ["bill": "42.75"],
            ["bill": 0.0],
            ["bill": -5.0],
            ["bill": Double.nan],
            ["bill": Double.infinity],
            ["bill": 100_000.0],
        ]
        for context in bad {
            XCTAssertNil(ScannedReceipt(context: context), "\(context)")
        }
    }

    func testAcceptsTheLargestBillTheKeypadCanShow() {
        XCTAssertEqual(ScannedReceipt(context: ["bill": 99_999.99])?.billCents, "9999999")
    }

    func testUnusableTaxBecomesZero() {
        for tax: Any in [-1.0, Double.nan, Double.infinity, 100_000.0, "3.20", NSNull()] {
            XCTAssertEqual(ScannedReceipt(context: ["bill": 40.0, "tax": tax])?.tax, 0, "\(tax)")
        }
        XCTAssertEqual(ScannedReceipt(context: ["bill": 40.0])?.tax, 0)
    }

    func testBillCentsRoundsFloatNoise() {
        // 0.29 * 100 is 28.999999999999996.
        XCTAssertEqual(ScannedReceipt(context: ["bill": 0.29])?.billCents, "29")
        XCTAssertEqual(ScannedReceipt(context: ["bill": 26.5])?.billCents, "2650")
    }
}
