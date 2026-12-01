#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
ROOT=$(pwd)
VERSION=$(awk '/^Version: / {print $2}' tv-app/control)
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT HUP INT TERM
mkdir -p dist "$TMP/control" "$TMP/data"
cp tv-app/control "$TMP/control/control"
cp -R tv-app/usr "$TMP/data/"
printf '2.0\n' > "$TMP/debian-binary"
# Avoid epoch-zero timestamps rejected by older webOS firmware.
tar --format=gnu --owner=0 --group=0 -czf "$TMP/control.tar.gz" -C "$TMP/control" .
tar --format=gnu --owner=0 --group=0 -czf "$TMP/data.tar.gz" -C "$TMP/data" .
OUT="$ROOT/dist/com.magichal.haoverlay_${VERSION}_all.ipk"
rm -f "$OUT"
(cd "$TMP" && ar r "$OUT" debian-binary control.tar.gz data.tar.gz)
printf '%s\n' "$OUT"
