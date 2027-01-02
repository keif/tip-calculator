# Changelog

Notable changes to the phone and watch apps, which share one version.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and versions follow [Semantic Versioning](https://semver.org/). How to cut a
release is in the README under [Releasing](README.md#releasing).

## [Unreleased]

### Added
- Keep the receipts you scan on your iPhone, with their bill, tip and total. The app asks after your first scan.
- A Receipts list, where you can correct the tip, add a place or note, count your share or the full total, and share or delete a receipt.

## [1.2.1] - 2026-12-26

### Added
- Tip on the bill before tax, as before, or after tax. The choice shows once there's tax & fees, and each device remembers it.
- Amounts show in the currency and number style of your region (for example 12,50 € in Germany) instead of always in dollars.

### Changed
- The phone and watch remember how you round, and what, instead of starting at "none" and "just the tip" every time.

### Fixed
- In countries that write a decimal comma, typing 12,50 into the bill or tax field no longer becomes 1250.

## [1.2.0] - 2026-12-16

### Changed
- New look and icon for the phone and watch: a coin peeking over the edge, with eyes that follow the tip.
- The app is called "Just Jason's Tip" everywhere, including under the icon.
- The phone's coin dial sits at the bottom of the screen, under your thumb.
- On the watch, rounding and splitting moved to a button at the top of the tip screen.
- Rounding choices read "just the tip", "the total" and "each share", and "Standard" is now "nearest".

### Added
- A Done button above the number pad on iPhone.

## [1.1.0] - 2026-12-13

### Added
- Split the bill between people, with an optional round-up of each share (#22).
- Scan a receipt with the camera to fill in the bill and tax (#32).
- A scanned receipt is sent to the watch, which opens straight to the tip (#40).
- Tax & fees on the watch, shown when a scanned receipt includes them (#40).
- App icon for the phone and watch (#28, #29).

### Changed
- The calculator is redesigned around a coin dial for picking the tip (#35, #37).
- The watch matches the coin dial look and fits on screen without scrolling (#38).
- The watch app now ships inside the iPhone app as its companion, and still works on its own (#40).
- The phone app's name shows as "Tip Calculator" (#30).
- Upgraded to Expo SDK 58 (#33).

### Fixed
- VoiceOver reads the tip amount along with the dial on the watch (#38).

## [1.0.0]

First version: tip calculator for iPhone and a standalone Apple Watch app.
