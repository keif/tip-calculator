import Foundation
import WatchConnectivity

/// A receipt confirmed in the iPhone app's scanner, as sent by
/// modules/watch-sync (`bill`, `tax`, `sentAt`).
struct ScannedReceipt: Equatable {
    /// The keypad holds at most 7 digits of cents.
    static let maxAmount = 99_999.99

    let bill: Double
    let tax: Double
    /// Makes every send unique: WatchConnectivity drops an application context
    /// identical to the last one, which would swallow a re-scan of the same bill.
    let sentAt: Double

    /// Nil unless the payload carries a usable bill; a bad tax becomes 0.
    init?(context: [String: Any]) {
        guard let bill = context["bill"] as? Double,
              bill.isFinite, bill > 0, bill <= Self.maxAmount else { return nil }
        let tax = context["tax"] as? Double ?? 0
        self.bill = bill
        self.tax = tax.isFinite && tax > 0 && tax <= Self.maxAmount ? tax : 0
        self.sentAt = context["sentAt"] as? Double ?? 0
    }

    /// The bill as the keypad's digit string, e.g. 26.5 → "2650".
    var billCents: String { String(Int((bill * 100).rounded())) }
}

/// Receives receipts from the iPhone app. Uses the application context, so
/// only the latest receipt matters and one sent while the watch app was closed
/// is delivered the next time it opens.
final class WatchSync: NSObject, ObservableObject, WCSessionDelegate {
    @Published private(set) var receipt: ScannedReceipt?

    func activate() {
        guard WCSession.isSupported() else { return }
        WCSession.default.delegate = self
        WCSession.default.activate()
    }

    func session(_ session: WCSession, activationDidCompleteWith state: WCSessionActivationState, error: Error?) {}

    func session(_ session: WCSession, didReceiveApplicationContext applicationContext: [String: Any]) {
        guard let receipt = ScannedReceipt(context: applicationContext) else { return }
        DispatchQueue.main.async { self.receipt = receipt }
    }
}
