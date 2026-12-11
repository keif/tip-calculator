import SwiftUI

@main
struct TipCalculatorWatchApp: App {
    @StateObject private var sync = WatchSync()

    var body: some Scene {
        WindowGroup {
            ContentView(sync: sync)
                .onAppear { sync.activate() }
        }
    }
}
