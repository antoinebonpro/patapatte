#!/bin/bash
# Fabrique Patapatte.app à côté de ce dossier (il faut les outils Xcode).
set -euo pipefail
cd "$(dirname "$0")"
A="../Patapatte.app"
mkdir -p "$A/Contents/MacOS" "$A/Contents/Resources"
cat > "$A/Contents/Info.plist" <<'P'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleName</key><string>Patapatte</string>
<key>CFBundleIdentifier</key><string>local.patapatte</string>
<key>CFBundleExecutable</key><string>Patapatte</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>1.0</string>
<key>LSMinimumSystemVersion</key><string>13.0</string>
<key>LSUIElement</key><true/>
<key>NSHighResolutionCapable</key><true/>
</dict></plist>
P
xcrun swiftc -O -swift-version 5 main.swift -o "$A/Contents/MacOS/Patapatte"
cp ../moteur.js bureau.html "$A/Contents/Resources/"
codesign --force --sign - "$A"
echo "Prêt : $(cd .. && pwd)/Patapatte.app"
