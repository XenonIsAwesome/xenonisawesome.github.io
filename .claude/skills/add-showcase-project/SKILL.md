---
name: add-showcase-project
description: Add or edit a project in this portfolio's scroll-driven project showcase (the pinned 3D ThinkPad section in index.html, with the project copy on the right). Covers gathering the project's facts, wiring logos and tech icons, the paragraph/TODO/tech tags, drawing the animated laptop screen (including capturing a real desktop app headlessly and redrawing it with skeleton placeholders), scroll length and pacing, the "More projects" list and /projects page, and verifying on desktop and phones. Use when the user says add/replace/update a project in the showcase or portfolio, change a project's screen animation, icons, paragraph or scroll length, or "do it like we did Perusal".
---

# Add a project to the showcase

The Work section of `index.html` is a **pinned, scroll-driven showcase**. A 3D ThinkPad sits on a white panel (left); the project's copy sits on the right. Scrolling spins the laptop, plays the project's **screen animation** (scrubbed by scroll position, not by time) and, while the screen faces away from you, swaps to the next project. Three projects are featured; everything else goes in "More projects" and on `/projects`.

Perusal was the first project built end to end. This skill is that process. Read the reference files when you reach the step that needs them.

## Where things live

| What | Where |
|---|---|
| Project blocks (`<article class="project">`), the pinned section, "More projects" | `index.html` (`<section id="work">`, `<section id="more">`) |
| Tech registry (`TECH`), timeline constants, per-project scroll weights | `js/showcase.js` |
| Screen drawings, one per project, same order as the articles | `js/mockups.js` (`MOCKS`, each with `.duration`) |
| 3D laptop (three.js), model credit rules | `js/laptop3d.js`, `assets/models/ATTRIBUTION.md` |
| Showcase / tag / TODO / phone layout styles | `css/projects.css` |
| Tech and project logos (SVG) | `assets/logos/` |
| Full project list page | `projects/index.html` |
| Capture + verify scripts | `.claude/skills/add-showcase-project/scripts/` |

## Workflow

Do the steps in order. Ask the user for anything marked **ask**; never invent facts, numbers or claims.

1. **Gather (ask).** Read the project's own README and notes first, and follow the user's instructions about *where* its design docs live (for Satsuma they said to use their notes vault, not the repo's `docs/`). Name; logo (SVG); a typeface feel; the "why I built it" paragraph *in their words* (offer to draft, with `[brackets]` where only they know); optional TODO list; the tech stack; the project link; what the laptop screen should show; whether there is a real app to capture. Anything missing stays a visible `[placeholder]`, and list placeholders at the end.
2. **Logos and tech icons.** See `references/assets-and-licences.md`. Official SVGs only (ask the user to drop them in `assets/logos/`; pasted images arrive as PNG, so ask for the SVG). Lowercase file names. Look at each logo on navy *and* white. Black logos get `invert: true` in `TECH`. Add every tech the project uses to the `TECH` registry in `js/showcase.js`.
3. **Typeface.** Pick a Google Font that suits the project (or ask for a custom one), add it to the Google Fonts `<link>` in `index.html`, set `--pf` on the article. Use plain text for the project name. (We tried a custom git-branch letter in Perusal's name; the user rejected it and wanted the plain serif.)
4. **Copy.** Sentence case, no hype words, no unverifiable claims. Tech named in the paragraph becomes an icon-and-name tag and is *removed* from "Additional tech used" automatically. Flag any factual claim the repo cannot back (Perusal's "Bun Rust rewrite" benchmark was the user's own claim: say so). Label wording the user chose: `TODO`, `Additional tech used`, `Selected work`.
5. **Markup.** Copy the article template below into `#work`; keep the order of articles = the order of `MOCKS`.
6. **Screen drawing.** Add a function to `js/mockups.js` and put it in `MOCKS` (same index as the article). If there is a real app or website, capture it first and redraw it. See `references/screen-drawing.md` and `references/capture-real-app.md`.
7. **Pacing.** Set `data-scroll` (length) on the article; tune `HOLD`/`DWELL` only if asked. See "Pacing" below.
8. **More projects.** Move anything displaced from the top three into the "More projects" rows and `projects/index.html` (name, one short line, stack · year, link).
9. **Verify** on desktop, 390×844 and 375×667 (see "Verify"), then summarise what is still placeholder. **Commit only when asked**; do it on the feature branch and say that GitHub Pages serves `main`, so a branch push is not live.

### Article template

```html
<article class="project" style="--pf: 'Font Name', serif" data-stack="rust gpui" data-scroll="1">
  <div class="pname"><span class="plogo"><img src="assets/logos/name.svg" alt="" width="60" height="60"></span>
    <h3 class="name">Project name</h3></div>
  <p class="why">The paragraph. Name tech inline like <span data-t="rust"></span>.</p>
  <!-- optional -->
  <div class="todo"><span class="mono">TODO</span>
    <ul><li>Ship <span data-t="windows"></span> builds</li></ul></div>
  <div class="techused"><span class="mono">Additional tech used</span><div class="chips"></div></div>
  <a class="plink" href="https://…" target="_blank" rel="noopener">View project</a>
</article>
```

- `data-stack` lists the whole stack; the chips list = stack minus what `.why` mentions with `data-t`. Tags in the TODO list never count as "mentioned".
- `data-t="key"` and `data-stack` keys must exist in `TECH`:

```js
rust: { name: 'Rust', color: '#f0a36b', icon: 'assets/logos/rust.svg', invert: true },  // invert: black logo on a dark page
typescript: { name: 'TypeScript', color: '#6fa8ff', letter: 'TS' },                    // no logo yet: a monogram placeholder
```

- The counter ("01 / 03") and ticks are written for **three** projects. For a different number, add/remove the `<i>` ticks in `.steps` (the text updates itself).

### Screen drawing template

```js
function myProject(ctx, t) {            // t = seconds into this drawing's story, driven by scroll
  ctx.fillStyle = '#0d1117'; ctx.fillRect(0, 0, W, H);          // W, H = 1280, 750
  // ...draw frame t; skeleton bars for content, real text only for UI chrome
}
myProject.duration = 12;                // the story length in the same seconds
export const MOCKS = [perusal, myProject, terminal];            // index = article index
```

### Pacing

Constants at the top of the timeline section of `js/showcase.js`:

- `data-scroll="N"` on an article: N times the normal scroll for that project (Perusal uses 6 because its story is long). The section height is computed from the weights, so nothing else changes.
- Progress through the whole section is `u / total`, where `total = sum(weights) + 0.8 × (projects − 1)`. Project *i* runs from `sum(previous weights) + 0.8·i` for its own weight; each transition is 0.8 units.
- `HOLD` (0.22 units): the screen story ends this long before the project's segment does, then holds its last frame so the ending is visible before the laptop turns away.
- `DWELL` (0.8): how much the laptop lingers while the screen faces you (0 = even turn, towards 1 = longer dwell). With 0.8 about 74% of a segment is spent within ±20° of straight-on.

### Verify

```bash
S=.claude/skills/add-showcase-project/scripts/verify
$S/mock-sheet.sh <MOCKS index> 1,4,8,12 /tmp/sheet.png        # the drawing at four times, no WebGL, fast
$S/shoot.sh 0.05 1440x900 /tmp/a.png                           # page at a scroll progress (about 40 s each: run in background and wait)
$S/shoot.sh 0.05 390x844  /tmp/b.png;  $S/shoot.sh 0.05 375x667 /tmp/c.png
```

Check: the paragraph, TODO and chips fit in the pinned half on both phones (`View project` fully visible); every logo is visible on navy; the screen story reaches its end before the segment does; no console errors. Serve over HTTP when testing by hand (`python3 -m http.server`); the canvas and ES modules do not work from `file://`.

## Rules that must not regress

- **Model credit.** The laptop is "Lenovo ThinkPad Laptop" by masanimations, CC BY 4.0. The footer credit and `assets/models/ATTRIBUTION.md` must stay while it is used.
- **Brand assets.** Use the official logos the user supplies; for Codex use the full wordmark lockup (its brand rule), not the word. Never redraw a brand logo from memory.
- **No invented content.** Placeholders stay visible in `[brackets]`; nothing fabricated in the screen drawing that claims a feature the project lacks.
- **Public repo.** Everything here is served publicly. No personal data (email, local paths) in markup or in this skill.

## More detail

- `references/screen-drawing.md` – the drawing API, timeline pattern, skeleton convention, scaling, colour sampling.
- `references/capture-real-app.md` – running a real desktop app headless, driving it, screenshotting it.
- `references/assets-and-licences.md` – logos, icons, the 3D model, licences.
- `references/pitfalls.md` – everything that went wrong once and how to avoid it.
- `references/case-study-perusal.md` – the Perusal build in order, with the decisions and why.
- `references/case-study-satsuma.md` – the second project: no binary to run, so its real frontend was rendered instead.
