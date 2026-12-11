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
    /// Also how the watch tells a new receipt from one it has already shown.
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

    private static let shownKey = "lastShownReceiptSentAt"
    private let defaults: UserDefaults

    init(defaults: UserDefaults = .standard) {
        self.defaults = defaults
    }

    func activate() {
        guard WCSession.isSupported() else { return }
        WCSession.default.delegate = self
        WCSession.default.activate()
    }

    /// The receipt to show for this context, or nil if it's unusable or was
    /// already shown. Remembers what it returns so it only opens once.
    func accept(_ context: [String: Any]) -> ScannedReceipt? {
        guard let receipt = ScannedReceipt(context: context),
              receipt.sentAt > defaults.double(forKey: Self.shownKey) else { return nil }
        defaults.set(receipt.sentAt, forKey: Self.shownKey)
        return receipt
    }

    private func show(_ context: [String: Any]) {
        guard let receipt = accept(context) else { return }
        DispatchQueue.main.async { self.receipt = receipt }
    }

    func session(_ session: WCSession, activationDidCompleteWith state: WCSessionActivationState, error: Error?) {
        // A context delivered while the app was suspended, and then killed
        // before it was opened, is only kept here; it isn't sent again.
        guard state == .activated else { return }
        show(session.receivedApplicationContext)
    }

    func session(_ session: WCSession, didReceiveApplicationContext applicationContext: [String: Any]) {
        show(applicationContext)
    }
}
