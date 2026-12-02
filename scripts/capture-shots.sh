#!/bin/sh
# Recapture official screenshots with headless Chrome. Requires the game server:
#   node serve.ts
# then:
#   sh scripts/capture-shots.sh
set -eu
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
TMP="$ROOT/scripts/.tmp-shots"
OUT="$ROOT/screenshots"
mkdir -p "$TMP" "$OUT"
CHROME=${CHROME:-google-chrome-stable}
PORT=${PORT:-8080}
for name in title play late end; do
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --no-sandbox \
    --no-first-run --no-default-browser-check --disable-extensions \
    --window-size=1280,720 --force-device-scale-factor=1 \
    --virtual-time-budget=4000 --run-all-compositor-stages-before-draw \
    --screenshot="$TMP/${name}.png" \
    "http://127.0.0.1:${PORT}/?shot=${name}&seed=aureole"
done
python3 - "$TMP" "$OUT" << 'PY'
import sys
from pathlib import Path
from PIL import Image
src, dst = Path(sys.argv[1]), Path(sys.argv[2])
for src_name, out_name in [
    ("title", "1-title.jpg"),
    ("play", "2-play.jpg"),
    ("late", "3-late.jpg"),
    ("end", "4-end.jpg"),
]:
    im = Image.open(src / f"{src_name}.png").convert("RGB")
    out = dst / out_name
    for q in range(88, 49, -4):
        im.save(out, "JPEG", quality=q, optimize=True, subsampling=0)
        if out.stat().st_size <= 262144:
            break
    print(out.name, out.stat().st_size)
PY
