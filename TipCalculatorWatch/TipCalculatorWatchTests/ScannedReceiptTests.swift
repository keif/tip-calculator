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

/// What decides whether a receipt opens the coin: the live delivery and the
/// context restored at launch can both hand over the same receipt.
final class WatchSyncAcceptTests: XCTestCase {
    private var defaults: UserDefaults!
    private var sync: WatchSync!

    override func setUp() {
        defaults = UserDefaults(suiteName: #file)
        defaults.removePersistentDomain(forName: #file)
        sync = WatchSync(defaults: defaults)
    }

    override func tearDown() {
        defaults.removePersistentDomain(forName: #file)
    }

    func testShowsANewReceiptOnce() {
        let context: [String: Any] = ["bill": 37.25, "tax": 3.07, "sentAt": 100.0]
        XCTAssertEqual(sync.accept(context)?.bill, 37.25)
        XCTAssertNil(sync.accept(context), "restored at launch after being shown live")
    }

    func testRemembersAcrossLaunches() {
        _ = sync.accept(["bill": 37.25, "sentAt": 100.0])
        let relaunched = WatchSync(defaults: defaults)
        XCTAssertNil(relaunched.accept(["bill": 37.25, "sentAt": 100.0]))
    }

    func testShowsALaterReceiptButNotAnOlderOne() {
        _ = sync.accept(["bill": 37.25, "sentAt": 100.0])
        XCTAssertNil(sync.accept(["bill": 12.00, "sentAt": 50.0]))
        XCTAssertEqual(sync.accept(["bill": 16.50, "sentAt": 200.0])?.bill, 16.50)
    }

    func testIgnoresAnEmptyOrUnusableContext() {
        XCTAssertNil(sync.accept([:]), "no receipt has ever been sent")
        XCTAssertNil(sync.accept(["bill": -1.0, "sentAt": 300.0]))
        // A rejected payload doesn't move the marker.
        XCTAssertEqual(sync.accept(["bill": 9.99, "sentAt": 250.0])?.bill, 9.99)
    }

    func testRequiresATimestamp() {
        // The phone always sends sentAt; without one there's no telling it apart.
        XCTAssertNil(sync.accept(["bill": 40.0]))
    }
}
