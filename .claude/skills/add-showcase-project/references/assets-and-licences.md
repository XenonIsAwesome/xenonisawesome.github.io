# Logos, icons and licences

## Logos and tech icons

- Put official **SVGs** in `assets/logos/`, lowercase names (`rust.svg`, `gitea.svg`, `windows.svg`, `macos.svg`). If the user pastes an image into chat it arrives as a PNG: say so and ask for the SVG file instead. Never trace or redraw a brand logo; a drawn stand-in is acceptable only as a clearly temporary placeholder (the `letter:` monogram in `TECH`).
- Register each tech in `TECH` (`js/showcase.js`): `{ name, color, icon: 'assets/logos/x.svg' }`. `color` is the colour of the name next to the icon; pick a lighter shade of the brand colour that is readable on the navy page. Add `invert: true` when the logo is black on transparent (Apple, Rust, GPUI): CSS then inverts it for the dark page.
- **Check every logo on navy `#0b132b` and on white** before wiring it. Some work as they are (Gitea, Windows, Forgejo, Codeberg's mono logo is white), some need inverting. A quick check page: an `<img>` per logo on two coloured divs, screenshot with headless Chromium.
- Logos are sized by CSS (`.tag img` is 18px tall, `width:auto`): wide logos keep their aspect.
- Project logo (next to the name) goes in `.plogo`; a project's own `assets/<name>.svg` is copied to `assets/logos/<name>.svg`.

### Decisions already made (keep consistent)

- **Codex:** full white wordmark lockup (logo + "Codex"), because their brand guidelines require the full lockup; the word is *not* repeated as text.
- **OpenCode:** the dark-framed variant (`opencode-logo-light.svg`, the file name is the opposite of how it looks) reads better on navy than the light-framed one; both files are kept.
- **Claude Code:** the Claude spark SVG with the name in a terracotta tone.
- The hero paragraph's AI-tool tags (Claude Code, Codex, Antigravity, OpenCode) and Python/C++ use the same `.tag` styling; the colours live in `css/style.css` (`.tag-*`).

## The 3D laptop model

"Lenovo ThinkPad Laptop" by masanimations, **CC BY 4.0**, Sketchfab, in `assets/models/thinkpad/` (the author's `license.txt` is kept there). Requirements:

1. Credit visibly on the page (the footer): `"Lenovo ThinkPad Laptop" (https://skfb.ly/ptQIL) by masanimations is licensed under Creative Commons Attribution (http://creativecommons.org/licenses/by/4.0/).` plus a note that it was modified (re-lit, screen replaced).
2. Link to the licence (done), indicate changes (done).
3. Do not remove either while the model is used. `assets/models/ATTRIBUTION.md` records this.

The model has no textures and no UVs on the display; `js/laptop3d.js` assigns materials by name and generates the display's UVs. three.js (MIT, r160) is vendored under `js/vendor/` with its licence; an import map in `index.html` maps `three` to it. Do not switch to a CDN.

## Other licences

`LICENSE` files of anything vendored stay with it. Fonts come from Google Fonts (OFL). Do not add images or logos whose licence the user has not confirmed.

## Logos that already contain the name (wordmarks)

Tauri's logo includes its name, like Codex's lockup, so the tag must show the logo alone, never the logo plus the word. In `TECH` set `wordmark: true`; `tagHTML` then renders `<span class="tag tag-wm">` with just the image. Tauri's wordmark is dark grey, so `.tag-wm` draws it on a light chip (`css/projects.css`). The chip must be `inline-flex` with `white-space: nowrap`, or a plain inline box splits across lines and the logo looks glitched.
