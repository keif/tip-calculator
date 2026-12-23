import XCTest
@testable import TipCalculatorWatch

/// Amounts show in the watch's region currency, like the phone.
final class MoneyTests: XCTestCase {
    // Formatters use non-breaking spaces; compare with plain ones.
    private func plain(_ text: String) -> String {
        text.replacingOccurrences(of: "\u{00A0}", with: " ").replacingOccurrences(of: "\u{202F}", with: " ")
    }

    func testUsesTheRegionCurrencyAndNumberStyle() {
        XCTAssertEqual(plain(Money.format(1234.5, locale: Locale(identifier: "en_US"))), "$1,234.50")
        XCTAssertEqual(plain(Money.format(1234.5, locale: Locale(identifier: "de_DE"))), "1.234,50 €")
        XCTAssertEqual(plain(Money.format(12.5, locale: Locale(identifier: "en_GB"))), "£12.50")
    }

    func testAlwaysShowsCents() {
        // No cents in yen, but the calculation works in cents.
        XCTAssertTrue(Money.format(1234.5, locale: Locale(identifier: "ja_JP")).hasSuffix("1,234.50"))
    }

    func testNeverShowsNegativeZero() {
        let us = Locale(identifier: "en_US")
        XCTAssertEqual(Money.format(-0.0, locale: us), "$0.00")
        XCTAssertEqual(Money.format(-0.001, locale: us), "$0.00")
    }

    func testFallsBackToDollarsWithNoRegion() {
        XCTAssertTrue(Money.format(5, locale: Locale(identifier: "en")).contains("5.00"))
    }
}
