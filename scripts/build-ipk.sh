#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
ROOT=$(pwd)
VERSION=$(awk '/^Version: / {print $2}' tv-app/control)
# Validate service metadata before packing (required by the TV installer).
python3 - <<'PY'
import json
from pathlib import Path
root = Path('tv-app/usr/palm')
app = json.loads((root / 'applications/com.magichal.haoverlay/appinfo.json').read_text())
package = json.loads((root / 'packages/com.magichal.haoverlay/packageinfo.json').read_text())
assert package['app'] == app['id'] == package['id']
for sid in package['services']:
    assert sid.startswith(app['id'] + '.')
    service = root / 'services' / sid
    metadata = json.loads((service / 'services.json').read_text())
    npm = json.loads((service / 'package.json').read_text())
    assert metadata['id'] == sid == npm['name']
    assert npm['version'] == app['version'] == package['version']
    assert any(x['name'] == sid for x in metadata['services'])
    assert all(x['name'].startswith(app['id'] + '.') for x in metadata['services'])
    assert (service / npm['main']).is_file()
PY
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT HUP INT TERM
mkdir -p dist "$TMP/control" "$TMP/data"
cp tv-app/control "$TMP/control/control"
cp -R tv-app/usr "$TMP/data/"
printf '2.0\n' > "$TMP/debian-binary"
# Avoid epoch-zero timestamps rejected by older webOS firmware.
tar --mtime=now --format=gnu --owner=0 --group=0 -czf "$TMP/control.tar.gz" -C "$TMP/control" .
tar --mtime=now --format=gnu --owner=0 --group=0 -czf "$TMP/data.tar.gz" -C "$TMP/data" .
OUT="$ROOT/dist/com.magichal.haoverlay_${VERSION}_all.ipk"
rm -f "$OUT"
(cd "$TMP" && ar rU "$OUT" debian-binary control.tar.gz data.tar.gz)
python3 - "$OUT" <<'PY'
import sys, tarfile, io
with open(sys.argv[1], 'rb') as f:
    assert f.read(8) == b'!<arch>\n'
    while True:
        h = f.read(60)
        if not h: break
        assert len(h) == 60 and h[58:60] == b'`\n'
        name = h[:16].decode().strip().rstrip('/')
        assert int(h[16:28]) > 0, 'Zero ar timestamp: ' + name
        size = int(h[48:58]); data = f.read(size)
        if name.endswith('.tar.gz'):
            with tarfile.open(fileobj=io.BytesIO(data), mode='r:gz') as t:
                for member in t:
                    assert member.mtime > 0, 'Zero tar timestamp: ' + member.name
        if size % 2: f.read(1)
PY
printf '%s\n' "$OUT"
