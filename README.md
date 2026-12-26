# Just Jason's Tip

A small tip calculator built two ways: a cross-platform **Expo / React Native** app (iOS, Android, web) and a companion **watchOS** app written in SwiftUI. Both implementations share the same calculation model — enter a bill, pick a tip percentage, and choose how you want the result rounded.

<p align="center">
  <img src="screens/calculator-ios.png" alt="React Native app on iOS" width="300" />
  <img src="screens/calculator-view.png" alt="Tip screen on Apple Watch" width="300" />
</p>

## Features

- **Bill input** with a numeric keypad and a clear button
- **Local currency:** amounts use the currency and number style of the device's region, on the phone and the watch
- **Receipt scanning** (iPhone): photograph or pick a receipt and the app reads the
  subtotal into Bill and the tax and fees into **Tax & fees**, which is added to the
  total and, unless you choose to tip after tax, not tipped on. The text is read on the phone with Apple Vision and
  nothing is uploaded; you confirm or edit the amounts before they're used.
- **Tip dial** you turn to set 0–30% (defaults to 20%): the top of a coin, sunk into
  the bottom of the screen, whose eyes follow the tip
- **Rounding options** applied to **just the tip**, **the total** or **each share**:
  - none, up (ceiling), down (floor) or nearest
- **Tip on** before tax (the default) or after tax, shown once there's tax & fees
  - Each device remembers your choice for next time
- **Live results** showing the tip amount and the final total
- **Tip jar** (iPhone and iPad): an optional tip for the developer, bought through the
  App Store. It unlocks nothing, and it's hidden when the store can't be reached
- **Guardrails** on rounding:
  - A 0% tip disables rounding, so a rounded total can never invent a tip
  - The total can never round below the bill (the tip can't go negative)

## Repository layout

```
tip-calculator/
├── App.tsx                     # React Native root component
├── modules/receipt-ocr/        # Local Expo module: on-device receipt OCR (Apple Vision)
├── src/                        # React Native app source
│   ├── components/             # BillInput, Total, TipDial, PeopleStepper, RoundingPicker, ReceiptScanner, TipJar
│   ├── hooks/useTipCalculator.ts   # Calculator state (React hook)
│   ├── utils/calculateTip.ts   # Core calculation logic (pure, unit-tested)
│   ├── utils/parseReceipt.ts   # Picks bill/tax out of receipt text (pure, unit-tested)
│   ├── utils/rounding.ts       # Rounding helpers
│   ├── types/                  # Shared TypeScript types
│   └── constants/              # Tip limits, rounding options, theme
├── modules/                    # Local native modules (receipt OCR, watch sync, tip jar)
├── targets/watch/              # watchOS app (SwiftUI), embedded in the iPhone app on prebuild
├── TipCalculatorWatch/         # XcodeGen project + XCTest suite for targets/watch
├── screens/                    # Reference screenshots
└── DEVELOPMENT_PLAN.md         # Original design notes and phase breakdown
```

## Calculation model

Both apps compute the tip identically. The rounding **target** decides what gets rounded:

- **Round the tip:** round the raw tip, then `total = bill + roundedTip`.
- **Round the total:** round `bill + rawTip`, clamp it to at least `bill`, then derive `tip = total − bill`.

On the phone, **Tax & fees** is added to what's owed without being tipped on:
`bill` in the rules above becomes `bill + tax`, except when computing the raw tip.
Choosing **Tip on: after tax** tips on that too: `rawTip = (bill + tax) × tip%`.
The watch has no tax keypad; tax reaches it only with a receipt scanned on the phone.

A 0% tip forces the rounding mode to none in either case. See
[`src/utils/calculateTip.ts`](src/utils/calculateTip.ts) (TypeScript) and
[`targets/watch/TipCalculator.swift`](targets/watch/TipCalculator.swift)
(Swift) for the two implementations.

Because the logic lives in two languages, [`TESTCASES.md`](TESTCASES.md) holds a
shared table of worked examples (inputs → expected tip/total) that both
implementations are expected to satisfy. Both sides run it as tests: a Jest suite
([`calculateTip.test.ts`](src/utils/__tests__/calculateTip.test.ts)) and an XCTest
case ([`TipCalculatorTests.swift`](TipCalculatorWatch/TipCalculatorWatchTests/TipCalculatorTests.swift)).
Change a row in the table, then update both.

---

## React Native app (Expo)

**Stack:** Expo `~58`, React Native `0.88`, React `19`, TypeScript. State is plain
`useState` — the app is small enough not to need a state library.

### Prerequisites

- Node.js 22.13+ (or 24.3+) and npm
- The [Expo Go](https://expo.dev/go) app for on-device testing, or an iOS/Android simulator

### Setup

```bash
npm install
```

### Run

```bash
npm run start     # start the Expo dev server (choose a target from the CLI)
npm run ios       # open in the iOS simulator
npm run android   # open in the Android emulator
npm run web       # run in the browser
```

### Test

```bash
npm test          # Jest unit tests for the calculation model
npx tsc --noEmit  # type check
```

CI runs both on every pull request.

### Tip jar

The three tips are consumable in-app purchases. Their product IDs are in
[`TipJarModule.swift`](modules/tip-jar/ios/TipJarModule.swift) and have to match App Store
Connect. To try them without real products, open `ios/JustJasonsTip.xcworkspace` in Xcode
after a prebuild, pick [`Tips.storekit`](modules/tip-jar/Tips.storekit) under
**Product > Scheme > Edit Scheme > Run > Options > StoreKit Configuration**, and run from
Xcode. Anywhere else the line stays hidden until the products exist in App Store Connect.

---

## watchOS app

A watchOS app ("Just Jason's Tip") with a Calculator-style keypad for entering
the bill, the same coin turned by the Digital Crown for the tip percentage, and a
tap-through to rounding and splitting. A receipt scanned on the iPhone is sent to
the watch over Watch Connectivity: the bill and tax arrive and the watch opens
straight to the coin.

The source lives in [`targets/watch/`](targets/watch). `expo prebuild` embeds it
in the iPhone app through [`@bacons/apple-targets`](https://github.com/EvanBacon/expo-apple-targets)
(see [`expo-target.config.js`](targets/watch/expo-target.config.js)), which is
how it ships. For working on the watch alone, a standalone Xcode project is
generated from
[`TipCalculatorWatch/project.yml`](TipCalculatorWatch/project.yml) with
[XcodeGen](https://github.com/yonaskolb/XcodeGen) — `project.yml` is the source
of truth and the generated `.xcodeproj` is not checked in, so you generate it
locally after cloning.

### Prerequisites

- Xcode with a watchOS SDK (deployment target: watchOS 10.0)
- [XcodeGen](https://github.com/yonaskolb/XcodeGen) (`brew install xcodegen`)

### Build and run

Generate the Xcode project first. This is required after cloning (the
`.xcodeproj` is gitignored) and any time you change `project.yml`:

```bash
cd TipCalculatorWatch
xcodegen generate
```

**Easiest — Xcode:** open `TipCalculatorWatch.xcodeproj`, pick any Apple Watch
simulator from the scheme dropdown, and hit Run. Xcode boots the simulator,
installs, and launches in one step. When building for a device, set your team
under **Signing & Capabilities** first.

**From the command line:** build, then install onto a *booted* simulator. Note
that `simctl install`/`launch` require the target to be running, so boot one
first and address it with `booted` rather than hard-coding a watch model (device
names change with each Xcode release — run `xcrun simctl list devices available`
to see what you have):

```bash
xcodebuild -project TipCalculatorWatch.xcodeproj -target TipCalculatorWatch \
  -sdk watchsimulator -arch arm64 build

# Boot a watch simulator (pick any available model), then show the Simulator UI
xcrun simctl boot "Apple Watch Series 11 (46mm)"
open -a Simulator

xcrun simctl install booted "build/Debug-watchsimulator/Tip Calculator.app"
xcrun simctl launch booted com.ikeif.tip-calculator.watchkitapp
```

### Test

Runs the `TESTCASES.md` table against `TipCalculator.swift` (⌘U in Xcode, or from
the command line, substituting any watch simulator you have):

```bash
xcodebuild test -project TipCalculatorWatch.xcodeproj -scheme TipCalculatorWatch \
  -destination 'platform=watchOS Simulator,name=Apple Watch Series 11 (46mm)'
```

CI runs them on a macOS runner for any PR that touches `TipCalculatorWatch/` or `targets/watch/`
([`watch.yml`](.github/workflows/watch.yml)).

---

## Releasing

The phone and watch apps ship together under one version.

- **Version:** `expo.version` in [`app.json`](app.json), as semver: a patch release for fixes, a minor one for features, a major one for breaking changes. `package.json` and `MARKETING_VERSION` in [`TipCalculatorWatch/project.yml`](TipCalculatorWatch/project.yml) carry the same number.
- **Build number:** `expo.ios.buildNumber` in `app.json`, with `expo.android.versionCode` as the same number (an integer there). It goes up by one with every upload and never resets: App Store Connect needs a new one per upload of a version, and Play needs a new one per upload across all versions. `CURRENT_PROJECT_VERSION` in `project.yml` matches it.
- On prebuild, `@bacons/apple-targets` copies both numbers into the embedded watch app. [`src/__tests__/version.test.ts`](src/__tests__/version.test.ts) fails if the copies drift apart or the version has no changelog section.

Every PR with a user-facing change adds a line to the top section of [`CHANGELOG.md`](CHANGELOG.md). If that section is already a released version, start a new `## [x.y.z] - Unreleased` section above it and bump the version to match.

To cut a release:

1. On a branch, replace `Unreleased` with today's date in the changelog heading. If anything has been uploaded since the last bump, bump `ios.buildNumber`, `android.versionCode` and `CURRENT_PROJECT_VERSION`. Run `scripts/marketing.sh` to capture fresh screenshots, video and GIFs into `marketing/<version>/` (needs [Maestro](https://maestro.dev) and `ffmpeg`), and commit them. Merge it.
2. Build and upload from `main`.
3. Tag the release commit and push the tag:

   ```bash
   git tag -a v1.1.0 -m "Just Jason's Tip 1.1.0"
   ```

   ```bash
   git push origin v1.1.0
   ```

4. Optionally, create a GitHub release from the tag and paste in the changelog section.

---

## Status

Early proof of concept. Both apps implement the full calculation flow; remaining
work (App Store prep, app icon, cross-device watch layout polish) is tracked
in [`DEVELOPMENT_PLAN.md`](DEVELOPMENT_PLAN.md).

---

## License

Copyright © 2026 Fully Baked Labs LLC. All rights reserved.
