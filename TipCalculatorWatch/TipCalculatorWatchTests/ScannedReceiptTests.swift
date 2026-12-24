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

/// What decides whether a receipt opens the coin. The live delivery and the
/// context restored at launch can hand over the same receipt, and one that
/// arrived in the background must survive the app being ended unseen.
final class WatchSyncShownTests: XCTestCase {
    private static let suite = "WatchSyncShownTests"
    private var defaults: UserDefaults!
    private var sync: WatchSync!

    override func setUp() {
        defaults = UserDefaults(suiteName: Self.suite)
        defaults.removePersistentDomain(forName: Self.suite)
        sync = WatchSync(defaults: defaults)
    }

    override func tearDown() {
        defaults.removePersistentDomain(forName: Self.suite)
    }

    private let first: [String: Any] = ["bill": 37.25, "tax": 3.07, "sentAt": 100.0]

    func testAnUnseenReceiptSurvivesARelaunch() {
        // Delivered in the background, then the app is ended before it's opened.
        XCTAssertNotNil(sync.unshownReceipt(in: first))
        let relaunched = WatchSync(defaults: defaults)
        XCTAssertEqual(relaunched.unshownReceipt(in: first)?.bill, 37.25)
    }

    func testAShownReceiptDoesNotOpenAgain() {
        sync.markShown(sync.unshownReceipt(in: first)!)
        XCTAssertNil(sync.unshownReceipt(in: first))
        XCTAssertNil(WatchSync(defaults: defaults).unshownReceipt(in: first), "after a relaunch")
    }

    func testShowsALaterReceiptButNotAnOlderOne() {
        sync.markShown(sync.unshownReceipt(in: first)!)
        XCTAssertNil(sync.unshownReceipt(in: ["bill": 12.00, "sentAt": 50.0]))
        XCTAssertEqual(sync.unshownReceipt(in: ["bill": 16.50, "sentAt": 200.0])?.bill, 16.50)
    }

    func testMarkingAnOlderReceiptKeepsTheNewerMark() {
        let older = sync.unshownReceipt(in: first)!
        sync.markShown(sync.unshownReceipt(in: ["bill": 16.50, "sentAt": 200.0])!)
        sync.markShown(older)
        XCTAssertNil(sync.unshownReceipt(in: ["bill": 9.99, "sentAt": 150.0]))
    }

    func testIgnoresAnEmptyOrUnusableContext() {
        XCTAssertNil(sync.unshownReceipt(in: [:]), "no receipt has ever been sent")
        XCTAssertNil(sync.unshownReceipt(in: ["bill": -1.0, "sentAt": 300.0]))
        // The phone always sends sentAt; without one there's no telling it apart.
        XCTAssertNil(sync.unshownReceipt(in: ["bill": 40.0]))
    }
}
