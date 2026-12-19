#!/bin/bash
# Render one screen drawing (js/mockups.js) at several times into a 2x2 contact sheet. No WebGL, fast.
#
#   mock-sheet.sh <index in MOCKS> <t1,t2,t3,t4> <out.png>      e.g.  mock-sheet.sh 0 0.9,3.2,6.4,12 sheet.png
#
# Times are in the drawing's own seconds (0 .. its .duration). Fonts load from Google Fonts like on the site.
set -e
IDX=$1; TIMES=$2; OUT=$3
REPO=$(git rev-parse --show-toplevel)
CHROME=${CHROME:-$(ls -d ~/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell 2>/dev/null | tail -1)}
S=$(mktemp -d); trap 'kill $SRV 2>/dev/null; rm -rf "$S"' EXIT
PORT=$(python3 -c 'import socket; s = socket.socket(); s.bind(("", 0)); print(s.getsockname()[1])')   # a free port, so a stale server can never answer
ln -s "$REPO/js" "$S/js"
cat > "$S/index.html" <<HTML
<!DOCTYPE html><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=JetBrains+Mono&display=swap" rel="stylesheet">
<body style="margin:0;background:#333"><canvas id="sheet" width="1280" height="750"></canvas>
<script type="module">
import { MOCKS } from './js/mockups.js';
await document.fonts.load('500 20px "Instrument Sans"'); await document.fonts.load('700 20px "Instrument Sans"'); await document.fonts.load('400 20px "JetBrains Mono"');
const times = '$TIMES'.split(',').map(Number), sheet = document.getElementById('sheet').getContext('2d');
const c = document.createElement('canvas'); c.width = 1280; c.height = 750; const x = c.getContext('2d');
times.slice(0, 4).forEach((t, i) => { MOCKS[$IDX](x, t); sheet.drawImage(c, 0, 0, 1280, 750, (i % 2) * 640, Math.floor(i / 2) * 375, 640, 375); });
</script>
HTML
python3 -m http.server "$PORT" --directory "$S" >/dev/null 2>&1 & SRV=$!
sleep 0.8
"$CHROME" --no-sandbox --hide-scrollbars --screenshot="$OUT" --window-size=1280,750 --virtual-time-budget=5000 "http://localhost:$PORT/index.html" >/dev/null 2>&1
echo "$OUT"
