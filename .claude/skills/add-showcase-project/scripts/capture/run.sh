#!/bin/bash
# Run a GUI app in a virtual display, drive it with keys/clicks and screenshot it.
#
#   run.sh <WxH> <outdir> <settle-seconds> <app> [app args...] -- <step> [step ...]
#
# Example (a desktop app opened on a local repo, 1440x900):
#   APP_HOME=/tmp/app-home XDG_CONFIG_HOME=/tmp/app-cfg \
#   run.sh 1440x900 frames 11 /path/to/app /path/to/repo my-branch --base HEAD~8 -- \
#          shot:review key:n key:n shot:diff key:u shot:split key:ctrl+p type:split shot:palette
#
# Use a throwaway data/config dir for the app (env vars above) so its real settings are never touched.
# Steps are documented in drive.py. Needs: xvfb-run, xwd, python3 with Pillow+numpy (xwd2png.py),
# and python-xlib for the driver (set PY to the interpreter that has it).
set -e
SIZE=$1; OUT=$2; SETTLE=$3; shift 3
APP=(); while [ "$1" != "--" ]; do APP+=("$1"); shift; done; shift
HERE=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$OUT"; export OUTDIR=$(cd "$OUT" && pwd)
export PY=${PY:-python3} HERE SETTLE
export APP_CMD=$(printf '%q ' "${APP[@]}") STEPS=$(printf '%q ' "$@")
timeout "${TIMEOUT:-120}" xvfb-run -a -s "-screen 0 ${SIZE}x24" bash -c '
  eval "$APP_CMD" > "$OUTDIR/app.log" 2>&1 &
  APP_PID=$!
  sleep "$SETTLE"
  eval "\"$PY\" \"$HERE/drive.py\" $STEPS"
  kill $APP_PID 2>/dev/null || true
'
ls "$OUTDIR"/*.png
