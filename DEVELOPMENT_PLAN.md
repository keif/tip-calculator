# Just Jason's Tip - Development Plan

## Overview

A simple React Native tip calculator app for iOS. Input a bill total, turn a dial to set the tip percentage, and choose a rounding preference.

## Tech Stack

- **Framework:** React Native (Expo managed workflow)
- **Language:** TypeScript
- **State Management:** React useState (app is simple enough)
- **Styling:** StyleSheet (built-in) or NativeWind if you prefer Tailwind
- **Testing:** Jest + React Native Testing Library

### Why Expo?

- Faster setup, no Xcode configuration headaches
- Easy to share with friends via Expo Go app (no TestFlight needed initially)
- Can eject to bare workflow later if needed

---

## Features

### Core

1. **Bill Input** - Numeric input for the total bill amount
2. **Tip Percentage Dial** - Turn the coin to set 0-30%
3. **Rounding Options** - Toggle between:
   - No rounding
   - Round up (ceiling)
   - Round down (floor)
   - Standard rounding (nearest)
4. **Results Display** - Show tip amount and final total

### Nice-to-Have (Future)

- ~~Split bill among multiple people~~ (shipped in both apps, see TESTCASES.md rows 15-25)
- Preset percentage buttons (15%, 18%, 20%)
- Dark mode support
- Haptic feedback on the dial
- Save scanned receipts to the device automatically
  - Today the app deletes its copy of the photo once it's read, and PRIVACY.md says so. Update the policy in the same release.
  - To decide: keep them in the app or in Photos, on by default or opt-in, photo only or with the bill, tip and total, and how to delete them
- Cloud backup the user can set up (needs saved receipts first)
  - To decide: iCloud only (no account or server of ours) or other providers too
  - Receipts would leave the device, so PRIVACY.md and the App Store privacy answers need a review

---

## Component Structure

```
src/
├── App.tsx                 # Root component
├── components/
│   ├── BillInput.tsx       # Text input for bill amount
│   ├── TipDial.tsx         # Percentage dial, tip + total
│   ├── PeopleStepper.tsx   # Split count + per-person share
│   └── RoundingPicker.tsx  # Rounding option selector
├── hooks/
│   └── useTipCalculator.ts # Core calculation logic
├── utils/
│   └── rounding.ts         # Rounding helper functions
├── types/
│   └── index.ts            # TypeScript types
└── constants/
    └── index.ts            # Default values, limits
```

---

## Implementation Phases

### Phase 1: Project Setup

- [x] Initialize Expo project with TypeScript template
- [x] Set up folder structure
- [ ] Configure ESLint/Prettier (optional)
- [x] Verify app runs on iOS simulator

### Phase 2: Core Logic

- [x] Create `useTipCalculator` hook
  - Inputs: bill amount, tip percentage, rounding mode
  - Outputs: tip amount, total amount
- [x] Create `rounding.ts` utility functions
- [x] Write unit tests for calculation logic

### Phase 3: UI Components

- [x] Build `BillInput` component
  - Numeric keyboard
  - Currency formatting
  - Clear button
- [x] Build `TipSlider` component (since replaced by `TipDial`)
  - Range: 0-30% (configurable)
  - Display current percentage
- [x] Build `RoundingPicker` component
  - Segmented control or button group
  - Options: None, Up, Down, Standard
- [x] Build `ResultsCard` component (since merged into `TipDial`)
  - Show tip amount
  - Show final total

### Phase 4: Integration & Styling

- [x] Assemble components in App.tsx
- [x] Apply consistent styling
- [x] Handle edge cases (empty input, 0 bill, etc.)
- [x] Test on iOS simulator

### Phase 5: Polish & Distribution

- [x] Add app icon (coin-percent design, phone and watch; see assets/icon.svg)
- [ ] Test on physical device via Expo Go
- [ ] Share with friends via Expo Go link
- [ ] (Optional) Build standalone IPA for TestFlight

---

## Rounding Logic

```typescript
type RoundingMode = 'none' | 'up' | 'down' | 'standard';

function applyRounding(value: number, mode: RoundingMode): number {
  switch (mode) {
    case 'up':
      return Math.ceil(value);
    case 'down':
      return Math.floor(value);
    case 'standard':
      return Math.round(value);
    case 'none':
    default:
      return value;
  }
}
```

---

## Key Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Expo vs bare RN | Expo | Faster setup, easier sharing |
| State management | useState | App is simple, no need for Redux/Zustand |
| Styling | StyleSheet | Keep dependencies minimal |
| Rounding applies to | Tip, total or per-person share | User picks the target; TESTCASES.md is the contract |

---

## Commands Reference

```bash
# Create project
npx create-expo-app tip-calculator --template expo-template-blank-typescript

# Run on iOS simulator
npx expo start --ios

# Run tests
npm test

# Build for iOS (when ready)
eas build --platform ios
```

---

## Next Steps

1. Review this plan
2. Initialize the Expo project
3. Start with Phase 2 (core logic) - get calculations working first
4. Build UI components around the working logic
