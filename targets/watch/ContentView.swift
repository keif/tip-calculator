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
                        .foregroundStyle(Theme.mint)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(.leading, 8)
                        .padding(.top, 4)

                    // Display - large, right aligned
                    Text(displayAmount)
                        .font(Theme.font(36))
                        .foregroundStyle(inputString.isEmpty ? Theme.mint.opacity(0.7) : Theme.mint)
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
                            CalcButton(label: "⌫", width: buttonWidth, height: buttonHeight, style: .edit) { deleteDigit() }
                        }
                        // Row 5: C and =
                        HStack(spacing: 2) {
                            CalcButton(label: "C", width: buttonWidth, height: buttonHeight, style: .edit) { inputString = "" }
                            CalcButton(label: "=", width: buttonWidth * 2 + 2, height: buttonHeight, style: .go) { saveAndShowResults() }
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
    var style: ButtonStyle = .digit
    let action: () -> Void

    enum ButtonStyle {
        case digit, edit, go
    }

    var backgroundColor: Color {
        switch style {
        case .digit: return Theme.surface
        case .edit: return Theme.tickOff
        case .go: return Theme.coin
        }
    }

    var body: some View {
        Button(action: action) {
            Text(label)
                .font(Theme.font(21))
                .foregroundStyle(style == .go ? Theme.ink : Theme.mint)
                .frame(width: width, height: height)
                .background(backgroundColor)
                .clipShape(RoundedRectangle(cornerRadius: 6))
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
        // No ScrollView: the coin takes whatever height is left, so everything
        // sits on one screen and the Crown only ever turns the dial.
        VStack(alignment: .leading, spacing: 0) {
            Text(currency(calculator.totalAmount))
                .font(Theme.font(48, .bold))
                .foregroundStyle(Theme.mint)
                .minimumScaleFactor(0.5)
            Text("\(Int(calculator.tipPercentage))% tip, \(currency(calculator.tipAmount))")
                .font(Theme.font(20))
                .foregroundStyle(Theme.mint)
                .minimumScaleFactor(0.7)
            // One line or the other: both would squeeze the coin on a 40mm watch.
            if calculator.people > 1 {
                Text("\(currency(calculator.perPersonAmount)) each, \(calculator.people) people")
                    .font(Theme.font(18, .bold))
                    .foregroundStyle(Theme.coin)
                    .minimumScaleFactor(0.7)
            } else {
                Text(billLine)
                    .font(Theme.font(16, .medium))
                    .foregroundStyle(Theme.mint)
                    .minimumScaleFactor(0.7)
            }

            CoinDial(percent: calculator.tipPercentage)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                // Out past the text margins to the edges of the screen.
                .padding(.horizontal, -10)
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
        }
        .lineLimit(1)
        .padding(.horizontal, 8)
        // The coin runs off the bottom of the screen.
        .ignoresSafeArea(edges: .bottom)
        .background(Theme.background.ignoresSafeArea())
        .navigationBarBackButtonHidden(true)
        .toolbar {
            ToolbarItem(placement: .topBarLeading) {
                Button {
                    inputString = ""
                    showingResults = false
                } label: {
                    Image(systemName: "arrow.left")
                }
                .accessibilityLabel("Back to the bill")
            }
            ToolbarItem(placement: .topBarTrailing) {
                NavigationLink(destination: SettingsView(calculator: calculator)) {
                    Image(systemName: "person.2.fill")
                }
                .accessibilityLabel("Round and split")
            }
        }
        .onAppear {
            isTipFocused = true
        }
    }

    /// Tax is only ever there after a receipt scanned on the phone.
    private var billLine: String {
        let bill = "on \(currency(calculator.billAmount))"
        return calculator.taxAmount > 0 ? "\(bill) + \(currency(calculator.taxAmount)) tax & fees" : bill
    }

    private func currency(_ amount: Double) -> String {
        String(format: "$%.2f", amount)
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

            // Tax only arrives with a scanned receipt; without it both choices tip the same.
            if calculator.taxAmount > 0 {
                Section("Tip on") {
                    Picker("Tip on", selection: $calculator.tipBase) {
                        ForEach(TipBase.allCases, id: \.self) { base in
                            Text(base.rawValue).tag(base)
                        }
                    }
                }
            }

            Section("Split") {
                Stepper(value: $calculator.people, in: TipCalculator.peopleRange) {
                    Text(calculator.people == 1 ? "Just Jason" : "\(calculator.people) people")
                        .font(Theme.font(22))
                        .lineLimit(1)
                        .minimumScaleFactor(0.5)
                }
            }
        }
        .tint(Theme.mint)
        .navigationTitle("Round & split")
    }
}

#Preview {
    ContentView(sync: WatchSync())
}
