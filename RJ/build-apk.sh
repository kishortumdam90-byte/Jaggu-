#!/usr/bin/env bash
set -euo pipefail

# Motka & Motki - Real Living 3D World Android APK Build Script
# Requires Node.js 20+/22+, Java 21, and Android SDK installed.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

echo "1. Building production web bundle (Ultra-HD Assets)..."
cd "$ROOT_DIR"
npm install --legacy-peer-deps --no-audit --no-fund
if [ ! -f "$ROOT_DIR/public/hd-world-assets/manifest.json" ]; then
  node "$ROOT_DIR/scripts/generate-hd-world-assets.mjs"
fi
npm run build
echo "   -> Web bundle size (dist/): $(du -sh "$ROOT_DIR/dist" | cut -f1)"

echo "2. Installing Capacitor 7 Android tools..."
npm install --no-save --legacy-peer-deps --no-audit --no-fund @capacitor/core@^7.4.0 @capacitor/cli@^7.4.0 @capacitor/android@^7.4.0

echo "3. Copying Capacitor config & generating Android project..."
cp "$SCRIPT_DIR/capacitor.config.json" "$ROOT_DIR/capacitor.config.json"
if [ ! -d "$ROOT_DIR/android" ]; then
  CI=true npx cap add android
fi
CI=true npx cap sync android
node "$SCRIPT_DIR/patch-android-permissions.mjs"

echo "4. Building debug APK with Gradle..."
cd "$ROOT_DIR/android"
chmod +x ./gradlew
./gradlew assembleDebug --stacktrace --no-daemon

APK_SRC="$ROOT_DIR/android/app/build/outputs/apk/debug/app-debug.apk"
APK_DST="$SCRIPT_DIR/MotkaMotki.apk"

if [ -f "$APK_SRC" ]; then
  cp "$APK_SRC" "$APK_DST"
  APK_SIZE=$(du -h "$APK_DST" | cut -f1)
  echo "SUCCESS! APK created at: $APK_DST ($APK_SIZE)"
else
  echo "ERROR: app-debug.apk not found at $APK_SRC. Check Gradle output above."
  exit 1
fi
