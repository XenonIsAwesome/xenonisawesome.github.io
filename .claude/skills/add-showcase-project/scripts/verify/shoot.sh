#!/bin/bash
# Screenshot the showcase with its scroll progress forced to a value, using headless Chromium + software WebGL.
#
#   shoot.sh <progress 0..1> <WxH> <out.png> [extra-css]
#
# Why not just scroll? Screenshots of a scrolled page are unreliable in headless Chromium (the sticky
# section comes out blank), so this serves a COPY of the site where progress() returns your value and the
# hero/nav are hidden. Progress is the whole section: with weights W and transitions of 0.8 units,
# a project spanning units [a, b) of the total sits at progress a/total .. b/total (see SKILL.md).
# Env: CHROME=<path to chrome-headless-shell> (auto-detected from the Playwright cache).
set -e
P=$1; SZ=$2; OUT=$3; EXTRA=$4
REPO=$(git rev-parse --show-toplevel)
CHROME=${CHROME:-$(ls -d ~/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell 2>/dev/null | tail -1)}
[ -x "$CHROME" ] || { echo "set CHROME to a chrome-headless-shell binary (npx playwright install chromium)"; exit 1; }
S=$(mktemp -d); trap 'kill $SRV 2>/dev/null; rm -rf "$S"' EXIT
PORT=$(python3 -c 'import socket; s = socket.socket(); s.bind(("", 0)); print(s.getsockname()[1])')   # a free port, so a stale server can never answer
for f in css assets projects; do [ -e "$REPO/$f" ] && ln -s "$REPO/$f" "$S/$f"; done
mkdir "$S/js"; cp "$REPO"/js/*.js "$S/js/"; ln -s "$REPO/js/vendor" "$S/js/vendor"
python3 - "$P" "$EXTRA" "$REPO" "$S" <<'PY'
import re, sys
p, extra, repo, s = sys.argv[1:5]
j = open(f"{s}/js/showcase.js").read()
j, n = re.subn(r"function progress\(\) \{.*?\n  \}", "function progress() { return %s; }" % p, j, count=1, flags=re.S)
assert n == 1, "could not patch progress() in js/showcase.js"
open(f"{s}/js/showcase.js", "w").write(j)
h = open(f"{repo}/index.html").read()
h = h.replace("</head>", "<style>html{scroll-behavior:auto!important}nav,header.hero{display:none!important}.showcase{height:100svh!important}%s</style></head>" % extra)
open(f"{s}/index.html", "w").write(h)
PY
python3 -m http.server "$PORT" --directory "$S" >/dev/null 2>&1 & SRV=$!
sleep 0.8
"$CHROME" --no-sandbox --hide-scrollbars --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist \
  --screenshot="$OUT" --window-size="${SZ/x/,}" --virtual-time-budget=5000 "http://localhost:$PORT/index.html" >/dev/null 2>&1
echo "$OUT"
