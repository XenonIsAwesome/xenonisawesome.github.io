# Capturing a real app to redraw it

Use this when a project has a desktop (or web) UI you can run. Goal: reference screenshots in every state the story will show, plus exact colours. The screenshots are **references only**: do not commit them (they can contain private code and paths); the screen drawing uses skeleton placeholders instead.

## Desktop app (what we did for Perusal)

Needs `xvfb-run`, `xwd`, and a Python venv with Pillow, numpy and python-xlib:

```bash
python3 -m venv /tmp/cap-venv && /tmp/cap-venv/bin/pip install python-xlib Pillow numpy
```

Run the app in a virtual display with a **throwaway data and config directory** so the user's real settings and history are never touched, and drive it with keys and clicks:

```bash
S=.claude/skills/add-showcase-project/scripts/capture
PY=/tmp/cap-venv/bin/python  APP_HOME=/tmp/app-home  XDG_CONFIG_HOME=/tmp/app-cfg \
$S/run.sh 1440x900 /tmp/frames 11 /path/to/app <app args> -- \
  shot:start key:n key:n wait:1 shot:diff key:u shot:split key:ctrl+p type:split shot:palette
```

`run.sh <screen WxH> <outdir> <seconds to let the app start> <app and args> -- <steps>`. Steps (see `drive.py`): `shot:NAME`, `key:n`, `key:ctrl+p`, `type:text`, `click:X,Y`, `dclick:X,Y`, `move:X,Y`, `wait:S`. Read each PNG, decide the next click from what you see, repeat.

Things we learned:

- **First-run dialogs block everything.** Find the setting that marks onboarding done and write it into the throwaway config (Perusal: `onboarded = true` in `$XDG_CONFIG_HOME/perusal/settings.toml`).
- **Window size.** With no window manager the window is placed at 0,0 and may be larger than a small screen. A 1440×900 screen showed Perusal almost whole; 1280×750 cut the edges off. Capture big, then design in the window's logical size.
- **Reach the states you need by keyboard first** (documented shortcuts), by click second. Perusal: `n`/`p` files, `u` split, `/` filter, `c` comment, `Ctrl+P` palette; open a commit by clicking it in the right panel; select a line by clicking it, then `c`.
- **Use real but harmless data.** We reviewed a local branch of Perusal's own repo (`app <repo> <branch> --base HEAD~8`). States that need a remote host (existing threads with Reply/Resolve, CI icon, AI review in progress) cannot be reached offline: ask the user for screenshots of those.
- Convert and sample: `xwd2png.py` is used automatically; sample colours as described in `screen-drawing.md`.

The binary may be older than the source. If the user has changed the UI recently, say the capture may differ.

## No built binary? Render the app's frontend instead

Satsuma (a Tauri app) had no built executable, and a native build needs a full toolchain. Its UI is a React frontend, and without Tauri present its hooks safely do nothing, so the *real components* can be rendered in plain headless Chromium:

1. Copy the frontend (`src`, `assets`, `public`, `tsconfig*.json`) into a **temp directory**, never into the user's repo, and install only what renders it (`react`, `react-dom`, `vite`, `@vitejs/plugin-react`, the app's `@fontsource/*` packages, `@tauri-apps/api`).
2. Add a small harness page that composes the real components and CSS into each state you need, driven by the URL (`?s=dropped|menu|toast&hover=2`). Dispatch key events from the harness to reach internal states (arrow keys moved Satsuma's wedge selection).
3. Run `vite`, screenshot each state with headless Chromium at the app's window size and `--force-device-scale-factor=2`, and sample colours from those images. Kill the dev server afterwards.

What you get is exact geometry and tokens (Satsuma's wedge radii, label font, overlay colour, toast padding) read straight from the source, plus pixel-true references. Runtime-derived tokens (Satsuma computes its hover orange from the theme) are only visible by sampling the render.

## Website or CLI

- Website: take screenshots with headless Chromium (the verify scripts find one in the Playwright cache; `npx playwright install chromium` if missing) at the size you will design for. A scripted Playwright session is better than Xvfb for web UIs.
- CLI/TUI: record the terminal output as text and draw it in a terminal-style drawing (see the `terminal` drawing in `js/mockups.js`); no capture tooling needed.

## What to record before drawing

For each scene: the layout regions and sizes in px, the colours of every surface, border and accent, the exact UI labels, which parts are content (skeletons) and which are chrome (real text), and the sequence of states the story walks through.
