# Drawing a project's laptop screen

The laptop's display is a canvas texture (1280×750). Each project has one drawing function in `js/mockups.js`. **The page does not play it by time.** `showcase.js` calls `draw(ctx, t)` with `t = progress-through-the-project × draw.duration`, so scrolling forward plays the story, scrolling back rewinds it, and when scrolling stops nothing moves. Write drawings as pure functions of `t`: no `Date.now()`, no state kept between calls.

## Contract

```js
function name(ctx, t) { /* paint a whole frame for time t, W×H = 1280×750 */ }
name.duration = 14.2;                 // seconds the story lasts; default 10 if omitted
export const MOCKS = [perusal, dashboard, terminal];   // same order as the <article>s
```

- Paint the whole frame every call (start with a background fill).
- `t` runs 0 → `duration` across the project's segment minus the `HOLD` at the end (the last frame then holds). End the story on a frame worth looking at.
- The screen is only redrawn while it can be seen and `t` changed, so a heavy drawing is fine.

## Helpers already in `js/mockups.js`

`rr`, `box(ctx,x,y,w,h,r,fill,stroke)`, `line`, `ring`, `dot`, `chevron`, `eye`, `bubble`, `mag`, `sparkle`, `cursor`, `lens` (Perusal's icon), text helpers `txt` / `t2` (`t2` can use the mono font), skeleton bars `skel(ctx,x,y,w,h,t,tone)`, and timing helpers `clamp`, `seg(t,a,b)` (0→1 between a and b), `ez(t,a,b)` (the same, eased), `lerp`, `alt` (ping-pong). Reuse them; add new helpers next to them.

## Conventions

- **Skeletons for content, real text for chrome.** Code, file names, commit titles, prose, avatars: grey shimmering bars (`skel`, shimmer is driven by `t`, so it also follows the scroll). Tabs, buttons, headings, key hints, palette command names: real text. This was the user's explicit request for Perusal.
- **Draw in the app's own coordinates, then scale.** Perusal is drawn in a 1440×844 "window" and scaled by `1280/1440` (`ctx.scale(…)` at the top of `appScene`), so numbers measured from real screenshots can be used as they are. Pick the logical size whose aspect matches 1280×750 (1.707); crop the real window's bottom if needed rather than distorting it.
- **Use the app's real theme colours.** Sample them from captures (below). Do not eyeball them: the first Perusal mock was "not enough like the interface" mostly because of layout and colour guesses.
- **Scenes and fades.** Build the story as scenes with `seg`/`ez` cross-fades (`globalAlpha`). Perusal: app scene 0–10.5 s, then a GitHub PR scene.
- **Anything that "looks like a feature" must be real.** Only draw states the product really has.

## Perusal's story (example timeline, seconds)

| t | What happens |
|---|---|
| 0–1.7 | Home: URL typed into the right-hand card, "Open review" pressed |
| 1.7–2.2 | Review opens (cross-fade) |
| 2.5–4.0 | Filter typed (`additions > 50`), file list narrows |
| 4.3–4.6 | Unified → split diff |
| 5.3–6.6 | Click a commit: "Only commit … · 8 files" strip, list narrows again |
| 7.0–8.1 | Select a line: selection pill, then the comment editor slides up |
| 8.0–9.6 | Type (skeleton text), "Add draft", thread card appears, Drafts shows 1 |
| 9.7–10.4 | Command palette (`split`) |
| 10.5–14.2 | GitHub PR page; "Open in Perusal" button slides in, cursor moves to it, click ripple |

`perusal.duration = 14.2`, `LOOP = 14.8` (the loop only matters for the mock-sheet script; the page never wraps).

## Sampling colours from a capture

```python
from PIL import Image
im = Image.open("frames/review.png").convert("RGB")
print("#%02x%02x%02x" % im.getpixel((700, 120)))     # pick points on flat areas, not on text or icons
```

Sample several points per surface; a point that lands on anti-aliased text gives a wrong colour. Cross-check with the app's theme file if it has one (Perusal: `crates/app/themes/dark.toml`).

## Checking a drawing

`scripts/verify/mock-sheet.sh <index> t1,t2,t3,t4 out.png` renders four moments into one image (fast, no WebGL). Check the story at its beginning, each scene change, and the end. Then `scripts/verify/shoot.sh` shows it on the laptop.
