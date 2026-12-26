#!/usr/bin/env bash
# Builds the app and captures release screenshots, video and GIFs into
# marketing/<version>/. Needs Xcode, ffmpeg and Maestro (https://maestro.dev).
set -euo pipefail
export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8  # CocoaPods needs a UTF-8 locale
cd "$(dirname "$0")/.."

VERSION=$(node -p "require('./app.json').expo.version")
OUT="$PWD/marketing/$VERSION"
BUILD="$PWD/.marketing-build"
PHONES=("iPhone 18 Pro Max" "iPad Pro 13-inch (M5)")
WATCH="Apple Watch Ultra 3 (49mm)"
PREFIX="mkt-$$-"  # per run, so cleanup never touches another run's simulators

# prebuild --clean replaces ios/ and cleanup deletes it, so never touch an existing one.
if [ -e ios ]; then echo "ios/ already exists; move it aside before running this." >&2; exit 1; fi

cleanup() {
  # boot() runs in a subshell, so find this run's simulators by name prefix.
  xcrun simctl list devices | sed -n "s/^ *$PREFIX.*(\([0-9A-F-]\{36\}\)).*/\1/p" | xargs -n1 xcrun simctl delete 2>/dev/null || true
  [ -f "$BUILD/package.json" ] && cp "$BUILD/package.json" "$BUILD/app.json" .
  rm -rf ios "$BUILD"
}
trap cleanup EXIT

mkdir -p "$OUT" "$BUILD"
# prebuild rewrites these two files; put them back afterwards.
cp package.json app.json "$BUILD/"
npx expo prebuild -p ios --clean --no-install >/dev/null
cp "$BUILD/package.json" "$BUILD/app.json" .
(cd ios && pod install >/dev/null)
xcodebuild -workspace ios/*.xcworkspace -scheme "$(basename ios/*.xcworkspace .xcworkspace)" \
  -configuration Release -destination 'generic/platform=iOS Simulator' -derivedDataPath "$BUILD/dd" \
  CODE_SIGNING_ALLOWED=NO -quiet build
APP=$(find "$BUILD/dd/Build/Products/Release-iphonesimulator" -maxdepth 1 -name '*.app' | head -1)

boot() { # name -> udid of a fresh simulator, booted with a clean status bar
  local id; id=$(xcrun simctl create "$PREFIX$1" "$1")
  xcrun simctl bootstatus "$id" -b >/dev/null
  xcrun simctl status_bar "$id" override --time 9:41 --batteryState charged \
    --batteryLevel 100 --wifiBars 3 --cellularBars 4 2>/dev/null || true
  echo "$id"
}

for device in "${PHONES[@]}"; do
  slug=$(echo "$device" | tr 'A-Z' 'a-z' | sed 's/[^a-z0-9]\{1,\}/-/g; s/-$//')
  id=$(boot "$device")
  xcrun simctl install "$id" "$APP"
  xcrun simctl io "$id" recordVideo --codec h264 --force "$BUILD/$slug.mov" & rec=$!
  sleep 1
  maestro --udid "$id" test -e OUT="$OUT/$slug" marketing/flows/phone.yaml
  kill -INT "$rec"; wait "$rec" || true
  # Web-sized MP4 and a small looping GIF for the marketing pages.
  ffmpeg -loglevel error -y -i "$BUILD/$slug.mov" -vf "scale=720:-2" -c:v libx264 \
    -crf 28 -pix_fmt yuv420p -movflags +faststart -an "$OUT/$slug.mp4"
  ffmpeg -loglevel error -y -i "$BUILD/$slug.mov" -vf \
    "fps=10,scale=320:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=64[p];[b][p]paletteuse" \
    "$OUT/$slug.gif"
  xcrun simctl delete "$id"
done

# Watch: still image only; its screen can't be driven by script reliably.
WATCH_APP=$(find "$APP" -path '*Watch*' -name '*.app' -maxdepth 3 | head -1)
if [ -n "$WATCH_APP" ]; then
  id=$(boot "$WATCH")
  xcrun simctl install "$id" "$WATCH_APP"
  xcrun simctl launch "$id" "$(defaults read "$WATCH_APP/Info" CFBundleIdentifier)" >/dev/null
  sleep 4
  xcrun simctl io "$id" screenshot "$OUT/watch.png" >/dev/null
fi

du -sh "$OUT"
