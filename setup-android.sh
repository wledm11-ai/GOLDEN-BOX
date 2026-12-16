#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT_DIR"

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "Node.js 22 and npm are required. Install them, then run this script again."
  exit 1
fi

npm install
npm run android:sync

echo ""
echo "Setup complete. Open this folder in Android Studio:"
echo "  $ROOT_DIR/android"
echo ""
echo "Then choose Build > Build Bundle(s) / APK(s) > Build APK(s)."
