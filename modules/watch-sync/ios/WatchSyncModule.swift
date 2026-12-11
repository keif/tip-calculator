import ExpoModulesCore
import WatchConnectivity

/// Hands confirmed receipts to the watch app (targets/watch/WatchSync.swift).
public class WatchSyncModule: Module {
  public func definition() -> ModuleDefinition {
    Name("WatchSync")

    // Activate at launch so the session is ready long before a scan finishes.
    OnCreate {
      WatchSession.shared.activate()
    }

    Function("sendReceipt") { (bill: Double, tax: Double) in
      WatchSession.shared.send([
        "bill": bill,
        "tax": tax,
        // Keeps a re-scan of the same receipt from being dropped as a duplicate.
        "sentAt": Date().timeIntervalSince1970,
      ])
    }
  }
}

private final class WatchSession: NSObject, WCSessionDelegate {
  static let shared = WatchSession()

  func activate() {
    guard WCSession.isSupported() else { return }
    WCSession.default.delegate = self
    WCSession.default.activate()
  }

  /// The application context keeps only the latest receipt and delivers it
  /// when the watch app next opens. Without a paired watch running the app
  /// there's nobody to tell, so this does nothing.
  func send(_ context: [String: Any]) {
    let session = WCSession.default
    guard WCSession.isSupported(), session.activationState == .activated,
          session.isPaired, session.isWatchAppInstalled else { return }
    try? session.updateApplicationContext(context)
  }

  func session(_ session: WCSession, activationDidCompleteWith state: WCSessionActivationState, error: Error?) {}
  func sessionDidBecomeInactive(_ session: WCSession) {}
  // Called after switching to another watch; activate again for the new one.
  func sessionDidDeactivate(_ session: WCSession) { session.activate() }
}
