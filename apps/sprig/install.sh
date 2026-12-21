#!/bin/sh
# Installs or updates the sprig macOS app:
#
#   curl -fsSL https://raw.githubusercontent.com/miha53cevic/quiver/main/apps/sprig/install.sh | sh
#
# What it does:
#   1. Picks /Applications, or ~/Applications if /Applications isn't writable.
#   2. Downloads Sprig.app from sprig's release that quiver's releases.json names
#      (on miha53cevic/quiver) and unpacks it in a temporary folder, deleted when the script ends.
#   3. Quits Sprig if it's open.
#   4. Moves the new Sprig.app into the folder. An older one there is replaced, and put back
#      if the move fails.
#
# What it doesn't do: use sudo, touch anything outside those two folders, or run the app.
#
# SPRIG_MANIFEST_URL overrides where releases.json is read,
# SPRIG_INSTALL_URL and SPRIG_INSTALL_DIR override the download and the folder (used by the tests).

set -eu

fail() {
  echo "sprig: $1" >&2
  exit 1
}

[ "$(uname -s)" = Darwin ] || fail "the sprig app is macOS-only for now"
[ "$(uname -m)" = arm64 ] || fail "the sprig app needs Apple silicon (arm64)"

# The download quiver's releases.json names for sprig: only a sprig-v<x.y.z> release of quiver's
MANIFEST="${SPRIG_MANIFEST_URL:-https://raw.githubusercontent.com/miha53cevic/quiver/main/releases.json}"
if [ -n "${SPRIG_INSTALL_URL:-}" ]; then
  URL="$SPRIG_INSTALL_URL"
else
  # read first, then picked: in a pipe, sh would only see sed fail
  JSON=$(curl -fsSL "$MANIFEST") || fail "couldn't read $MANIFEST"
  URL=$(printf '%s\n' "$JSON" | sed -n 's|.*"asset": *"\(https://github.com/miha53cevic/quiver/releases/download/sprig-v[0-9]*\.[0-9]*\.[0-9]*/Sprig-darwin-arm64.zip\)".*|\1|p' | head -n 1)
  [ -n "$URL" ] || fail "quiver's releases.json lists no sprig release yet"
fi

# 1. Pick the folder
if [ -n "${SPRIG_INSTALL_DIR:-}" ]; then
  DEST="$SPRIG_INSTALL_DIR"
elif [ -w /Applications ]; then
  DEST=/Applications
else
  DEST="$HOME/Applications"
fi
mkdir -p "$DEST"

# 2. Download and unpack into a temporary folder
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

echo "Downloading sprig…"
curl -fL --progress-bar "$URL" -o "$TMP/sprig.zip" || fail "couldn't download $URL"
ditto -x -k "$TMP/sprig.zip" "$TMP/new" || fail "couldn't unpack the download"
[ -f "$TMP/new/Sprig.app/Contents/Info.plist" ] || fail "the download has no Sprig.app"
VERSION=$(defaults read "$TMP/new/Sprig.app/Contents/Info" CFBundleShortVersionString 2>/dev/null || echo "?")

# 3. Quit Sprig if it's open, so it isn't replaced while running
if pgrep -f "$DEST/Sprig.app/Contents/MacOS/" >/dev/null 2>&1; then
  echo "Quitting the open Sprig…"
  osascript -e 'quit app "Sprig"' >/dev/null 2>&1 || true
  while pgrep -f "$DEST/Sprig.app/Contents/MacOS/" >/dev/null 2>&1; do sleep 1; done
fi

# 4. Replace the old app; put it back if that fails
if [ -e "$DEST/Sprig.app" ]; then
  mv "$DEST/Sprig.app" "$TMP/old.app" || fail "couldn't move the old $DEST/Sprig.app aside"
fi
if ! mv "$TMP/new/Sprig.app" "$DEST/Sprig.app"; then
  [ -e "$TMP/old.app" ] && mv "$TMP/old.app" "$DEST/Sprig.app"
  fail "couldn't put Sprig.app in $DEST"
fi

echo "sprig $VERSION is in $DEST/Sprig.app."
echo "Open it, then App (the plug in the tab strip) installs the sprig command and the agent skills."
