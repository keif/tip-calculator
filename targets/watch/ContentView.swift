import SwiftUI

struct ContentView: View {
    @ObservedObject var sync: WatchSync
    @StateObject private var calculator = TipCalculator()
    @Environment(\.scenePhase) private var scenePhase
    @State private var inputString: String = ""
    @State private var showingResults = false

    var body: some View {
        NavigationStack {
            GeometryReader { geometry in
                let width = geometry.size.width
                let height = geometry.size.height
                let buttonWidth = (width - 24) / 3
                let buttonHeight: CGFloat = (height - 70) / 5  // 5 rows of buttons

                VStack(spacing: 0) {
                    // App title
                    Text("Just Jason's Tip")
                        .font(Theme.font(13, .medium))
                        .foregroundStyle(Theme.muted)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(.leading, 8)
                        .padding(.top, 4)

                    // Display - large, right aligned
                    Text(displayAmount)
                        .font(Theme.font(36))
                        .foregroundStyle(inputString.isEmpty ? Theme.muted : .white)
                        .minimumScaleFactor(0.4)
                        .lineLimit(1)
                        .frame(maxWidth: .infinity, alignment: .trailing)
                        .padding(.trailing, 8)
                        .frame(height: 36)

                    // Number pad
                    VStack(spacing: 2) {
                        // Row 1: 7 8 9
                        HStack(spacing: 2) {
                            CalcButton(label: "7", width: buttonWidth, height: buttonHeight) { appendDigit("7") }
                            CalcButton(label: "8", width: buttonWidth, height: buttonHeight) { appendDigit("8") }
                            CalcButton(label: "9", width: buttonWidth, height: buttonHeight) { appendDigit("9") }
                        }
                        // Row 2: 4 5 6
                        HStack(spacing: 2) {
                            CalcButton(label: "4", width: buttonWidth, height: buttonHeight) { appendDigit("4") }
                            CalcButton(label: "5", width: buttonWidth, height: buttonHeight) { appendDigit("5") }
                            CalcButton(label: "6", width: buttonWidth, height: buttonHeight) { appendDigit("6") }
                        }
                        // Row 3: 1 2 3
                        HStack(spacing: 2) {
                            CalcButton(label: "1", width: buttonWidth, height: buttonHeight) { appendDigit("1") }
                            CalcButton(label: "2", width: buttonWidth, height: buttonHeight) { appendDigit("2") }
                            CalcButton(label: "3", width: buttonWidth, height: buttonHeight) { appendDigit("3") }
                        }
                        // Row 4: 0 00 ⌫
                        HStack(spacing: 2) {
                            CalcButton(label: "0", width: buttonWidth, height: buttonHeight) { appendDigit("0") }
                            CalcButton(label: "00", width: buttonWidth, height: buttonHeight) { appendDigit("00") }
                            CalcButton(label: "⌫", width: buttonWidth, height: buttonHeight, style: .gray) { deleteDigit() }
                        }
                        // Row 5: C and =
                        HStack(spacing: 2) {
                            CalcButton(label: "C", width: buttonWidth, height: buttonHeight, style: .gray) { inputString = "" }
                            CalcButton(label: "=", width: buttonWidth * 2 + 2, height: buttonHeight, style: .gold) { saveAndShowResults() }
                        }
                    }
                    .padding(.horizontal, 8)
                }
            }
            // Ignore only the bottom edge so the keypad can reach the bottom of
            // the screen. The top safe area is left intact on purpose: watchOS
            // draws the system clock there, and ignoring it caused the right-
            // aligned amount to render underneath the time on larger watches.
            .ignoresSafeArea(edges: .bottom)
            .background(Theme.background.ignoresSafeArea())
            .toolbar(.hidden)
            .navigationBarHidden(true)
            .navigationDestination(isPresented: $showingResults) {
                ResultsView(calculator: calculator, inputString: $inputString, showingResults: $showingResults)
            }
        }
        .onChange(of: sync.pending, initial: true) { openPendingReceipt() }
        .onChange(of: scenePhase) { openPendingReceipt() }
    }

    /// Shows a receipt from the phone, but only while the app is on screen,
    /// so one delivered in the background still opens when you look.
    private func openPendingReceipt() {
        guard scenePhase == .active, let receipt = sync.pending else { return }
        sync.markShown(receipt)
        // Checked on the phone already, so skip the keypad and go to the coin.
        calculator.billAmount = receipt.bill
        calculator.taxAmount = receipt.tax
        inputString = receipt.billCents
        showingResults = true
    }

    private var displayAmount: String {
        if inputString.isEmpty {
            return "$0.00"
        }
        let cents = Int(inputString) ?? 0
        let dollars = Double(cents) / 100.0
        return String(format: "$%.2f", dollars)
    }

    private func appendDigit(_ digit: String) {
        if inputString.count < 7 {
            inputString += digit
        }
    }

    private func deleteDigit() {
        if !inputString.isEmpty {
            inputString.removeLast()
        }
    }

    private func saveAndShowResults() {
        guard !inputString.isEmpty else { return }
        let cents = Int(inputString) ?? 0
        calculator.billAmount = Double(cents) / 100.0
        // Receipts skip the keypad, so a bill entered here is always typed by
        // hand and has no receipt tax behind it.
        calculator.taxAmount = 0
        showingResults = true
    }
}

struct CalcButton: View {
    let label: String
    let width: CGFloat
    let height: CGFloat
    var style: ButtonStyle = .dark
    let action: () -> Void

    enum ButtonStyle {
        case dark, gray, gold
    }

    var backgroundColor: Color {
        switch style {
        case .dark: return Theme.surface
        case .gray: return Theme.outline
        case .gold: return Theme.gold
        }
    }

    var body: some View {
        Button(action: action) {
            Text(label)
                .font(Theme.font(21))
                .foregroundStyle(style == .gold ? Theme.ink : .white)
                .frame(width: width, height: height)
                .background(backgroundColor)
                .clipShape(Capsule())
        }
        .buttonStyle(.plain)
    }
}

struct ResultsView: View {
    @ObservedObject var calculator: TipCalculator
    @Binding var inputString: String
    @Binding var showingResults: Bool
    @FocusState private var isTipFocused: Bool

    var body: some View {
        // No ScrollView: the coin shrinks to fit so everything sits on one
        // screen, and the Crown only ever turns the dial.
        VStack(spacing: 4) {
            CoinDial(
                percent: calculator.tipPercentage,
                total: calculator.totalAmount,
                tip: calculator.tipAmount
            )
            .frame(maxHeight: .infinity)
            .focusable()
            .focused($isTipFocused)
            .focusEffectDisabled()
            .digitalCrownRotation(
                $calculator.tipPercentage,
                from: CoinDial.range.lowerBound,
                through: CoinDial.range.upperBound,
                by: 1,
                sensitivity: .medium,
                isContinuous: false,
                isHapticFeedbackEnabled: true
            )
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("Tip percentage")
            .accessibilityValue("\(Int(calculator.tipPercentage)) percent, tip \(currency(calculator.tipAmount)), total \(currency(calculator.totalAmount))")
            .accessibilityAdjustableAction { direction in
                let step: Double = direction == .increment ? 1 : -1
                calculator.tipPercentage = min(CoinDial.range.upperBound, max(CoinDial.range.lowerBound, calculator.tipPercentage + step))
            }

            row("Bill", currency(calculator.billAmount))

            if calculator.taxAmount > 0 {
                row("Tax & fees", currency(calculator.taxAmount))
            }

            if calculator.people > 1 {
                row("Each, \(calculator.people) people", currency(calculator.perPersonAmount), highlight: true)
            }

            NavigationLink(destination: SettingsView(calculator: calculator)) {
                Text("Round & split")
                    .font(Theme.font(16))
                    .foregroundStyle(Theme.gold)
                    .frame(maxWidth: .infinity, minHeight: 32)
                    .background(Theme.surface, in: Capsule())
            }
            .buttonStyle(.plain)
        }
        .padding(.horizontal, 4)
        // The capsule clears the rounded corners; reclaim the bottom inset for the coin.
        .ignoresSafeArea(edges: .bottom)
        .background(Theme.background.ignoresSafeArea())
        .navigationTitle("Tip")
        .navigationBarBackButtonHidden(true)
        .toolbar {
            ToolbarItem(placement: .topBarLeading) {
                Button {
                    inputString = ""
                    showingResults = false
                } label: {
                    Image(systemName: "arrow.left")
                }
            }
        }
        .onAppear {
            isTipFocused = true
        }
    }

    private func currency(_ amount: Double) -> String {
        String(format: "$%.2f", amount)
    }

    private func row(_ label: String, _ amount: String, highlight: Bool = false) -> some View {
        HStack {
            Text(label)
                .font(Theme.font(15, .medium))
                .foregroundStyle(Theme.muted)
            Spacer()
            Text(amount)
                .font(Theme.font(highlight ? 19 : 17, highlight ? .bold : .semibold))
                .foregroundStyle(highlight ? Theme.gold : .white)
        }
        .padding(.horizontal, 8)
    }
}

struct SettingsView: View {
    @ObservedObject var calculator: TipCalculator

    var body: some View {
        List {
            Section("Round") {
                Picker("What", selection: $calculator.roundingTarget) {
                    ForEach(RoundingTarget.allCases, id: \.self) { target in
                        Text(target.rawValue).tag(target)
                    }
                }

                Picker("How", selection: $calculator.roundingMode) {
                    ForEach(RoundingMode.allCases, id: \.self) { mode in
                        Text(mode.rawValue).tag(mode)
                    }
                }
            }

            Section("Split") {
                Stepper(value: $calculator.people, in: TipCalculator.peopleRange) {
                    Text(calculator.people == 1 ? "1 person" : "\(calculator.people) people")
                        .font(Theme.font(22))
                        .lineLimit(1)
                        .minimumScaleFactor(0.7)
                }
            }
        }
        .tint(Theme.gold)
        .navigationTitle("Round & split")
    }
}

#Preview {
    ContentView(sync: WatchSync())
}
