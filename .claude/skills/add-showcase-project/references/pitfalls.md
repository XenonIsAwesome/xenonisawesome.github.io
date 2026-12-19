# Pitfalls (each one happened)

**Testing**
- **Scrolled screenshots are blank in headless Chromium.** Do not scroll and screenshot. `scripts/verify/shoot.sh` serves a copy of the site whose `progress()` returns a fixed value.
- **WebGL needs software GL flags** in headless: `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`. Each WebGL screenshot takes ~40 s: run several in the background and wait for a marker file instead of polling.
- **A stale `http.server` on a fixed port serves a deleted folder** and produces blank screenshots. The scripts pick a free port; do the same in any new script.
- **`file://` breaks the canvas and ES modules.** Serve over HTTP.
- **Fonts:** the canvas only uses a font once it is loaded; harnesses must `await document.fonts.load(...)` before drawing.
- When capturing an app, a first-run/onboarding dialog hides the UI: pre-set the "onboarded" setting in the throwaway config.

**CSS**
- **Base rules before media-query overrides.** The TODO styles were appended after the phone `@media` block and silently beat its overrides. Keep each component's base rules above the `@media` block in `css/projects.css`.
- **Class-name collisions.** `.wordmark` was used for the Codex `<img>` in the hero paragraph and for the lid text on the laptop; the lid's text rendered over the hero. Prefix new classes.
- **Phone layout is the tightest part.** The pinned half is shared with the laptop; check 390×844 *and* the short 375×667. A longer paragraph, a longer TODO or a longer label can push "View project" off the bottom. There is a `max-height: 720px` block for short phones.
- A clipped element (`clip-path`) paints above later inline siblings; an SVG overlaid on it needs `position: relative; z-index: 1`. (Used while experimenting with custom glyphs; not in the final site.)

**JS and content**
- `data-t` tags in `.why` decide "mentioned"; if every tech is named in the paragraph the "Additional tech used" block hides itself.
- The Nth article uses the Nth drawing. A missing or reordered `MOCKS` entry shows the wrong screen.
- The timeline needs `data-scroll` ≥ 0.25; `HOLD` is absolute (units), so a longer project does not get a longer pause.
- Screen drawings must be pure functions of `t`; anything time-based breaks scroll-scrubbing.
- Nothing animates by itself any more, so the render loop stops when scroll settles; it restarts on `scroll`. Resizing re-renders once.

**Process**
- The first Perusal screen was drawn from the README and the user said it did not look like the interface. Capture the real app (or ask for screenshots) *before* drawing.
- Do not push or commit unprompted. A branch push is not live (GitHub Pages serves `main`); say so.
- Do not leave scratch files (captures, test sites) in the repo; use a temp directory.
