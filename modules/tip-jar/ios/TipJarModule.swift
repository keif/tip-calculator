import ExpoModulesCore
import StoreKit

/// Optional tips for the developer, sold as consumables. A tip unlocks
/// nothing, so there is nothing to deliver, restore or remember.
public class TipJarModule: Module {
  // Must match the products in App Store Connect and Tips.storekit.
  private static let productIDs = [
    "com.ikeif.tipcalculator.tip.small",
    "com.ikeif.tipcalculator.tip.medium",
    "com.ikeif.tipcalculator.tip.large",
  ]

  private var updates: Task<Void, Never>?

  public func definition() -> ModuleDefinition {
    Name("TipJar")

    // Purchases that complete outside leaveTip (a parent approving, or the app
    // closing mid-purchase) arrive here, and keep arriving until finished.
    OnCreate {
      updates = Task.detached {
        for await update in Transaction.updates {
          if case .verified(let transaction) = update { await transaction.finish() }
        }
      }
    }

    OnDestroy {
      updates?.cancel()
    }

    /// Cheapest first, priced in the user's own currency. Empty when purchases
    /// are restricted on this device.
    AsyncFunction("getTips") { () async throws -> [[String: String]] in
      guard AppStore.canMakePayments else { return [] }
      return try await Product.products(for: Self.productIDs)
        .sorted { $0.price < $1.price }
        .map { ["id": $0.id, "price": $0.displayPrice] }
    }

    AsyncFunction("leaveTip") { (id: String) async throws -> String in
      guard let product = try await Product.products(for: [id]).first else {
        throw Exception(name: "ERR_TIP_UNAVAILABLE", description: "That tip isn't available.")
      }
      switch try await Self.purchase(product) {
      case .success(.verified(let transaction)):
        await transaction.finish()
        return "thanks"
      case .success(.unverified(_, let error)):
        throw error
      case .pending:
        return "pending"
      case .userCancelled:
        return "cancelled"
      @unknown default:
        return "cancelled"
      }
    }
  }

  @MainActor
  private static func purchase(_ product: Product) async throws -> Product.PurchaseResult {
    // Naming the scene puts the payment sheet in the right window on iPad.
    if #available(iOS 17.0, *),
       let scene = UIApplication.shared.connectedScenes.first(where: { $0.activationState == .foregroundActive }) {
      return try await product.purchase(confirmIn: scene)
    }
    return try await product.purchase()
  }
}
