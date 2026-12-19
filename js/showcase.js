/* Scroll-driven project showcase.
   Scroll progress through the tall #work section drives everything:
     show phase       the laptop turns slowly from "screen facing right" to "screen facing left"
     transition       it finishes the full 360 degree spin; while the screen faces away
                      (yaw = 180) the screen content and the text switch to the next project
   Nothing here hijacks scrolling; it only reads the scroll position. */
import { createLaptop } from './laptop3d.js';
import { MOCKS } from './mockups.js';
import { tagHTML } from './tech.js';

const section = document.getElementById('work');
const visual = section && section.querySelector('.visual');
if (section && visual) {

  const projects = [...section.querySelectorAll('.project')];
  const N = projects.length;

  // inline tech in the paragraph, then "Additional tech used" = the rest of the stack
  projects.forEach(p => {
    // only tech named in the paragraph counts as "mentioned"; tags elsewhere (e.g. in the todo list) are just decoration
    const mentioned = new Set([...p.querySelectorAll('.why [data-t]')].map(el => el.dataset.t));
    p.querySelectorAll('[data-t]').forEach(el => { el.outerHTML = tagHTML(el.dataset.t); });
    const rest = (p.dataset.stack || '').split(/\s+/).filter(k => k && !mentioned.has(k));
    const box = p.querySelector('.techused');
    if (rest.length) box.querySelector('.chips').innerHTML = rest.map(k => tagHTML(k)).join('');
    else box.hidden = true;
  });

  /* ---------- the laptop (if WebGL or the model fails, the text still works) ---------- */
  let laptop = null;
  try { laptop = await createLaptop(visual); } catch (err) { console.warn('3D laptop unavailable:', err); }
  const sctx = laptop && laptop.screen.getContext('2d');

  const countEl = section.querySelector('.count');
  const ticks = [...section.querySelectorAll('.ticks i')];

  /* ---------- timeline ---------- */
  const SHOW = 1, TRANS = 0.8;            // relative scroll length of a show phase / a transition
  const VH_PER_UNIT = 90;                 // how much page scroll one unit costs, in svh
  const YAW_R = 36, YAW_L = -36;          // screen turned to the right / to the left
  const HOLD = 0.22;                      // the screen story ends this much (in units) before its show phase does, then holds its last frame
  const DWELL = 0.8;                      // 0 = even turn; towards 1 the laptop lingers while the screen faces you and turns faster at the sides
  // a project can ask for a longer stay with data-scroll="3" (3x the scroll of a normal one)
  const weights = projects.map(p => Math.max(0.25, +p.dataset.scroll || 1));
  const SHOWS = weights.map(w => SHOW * w);
  const TOTAL = SHOWS.reduce((s, v) => s + v, 0) + (N - 1) * TRANS;
  section.style.height = `${100 + TOTAL * VH_PER_UNIT}svh`;   // pinned screen + the scroll the timeline needs
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const easeIO = t => 0.5 - 0.5 * Math.cos(Math.PI * t);
  const dwell = f => f + DWELL * Math.sin(2 * Math.PI * f) / (2 * Math.PI);   // slow through the middle (screen facing you), fast at the ends
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function timeline(p) {
    const u = clamp(p) * TOTAL;
    const op = new Array(N).fill(0);
    let t = 0;
    for (let i = 0; i < N; i++) {
      const len = SHOWS[i];
      if (u <= t + len || i === N - 1) {
        const f = clamp((u - t) / len);
        op[i] = 1;
        return { screen: i, yaw: reduced ? -18 : YAW_R + (YAW_L - YAW_R) * dwell(f), op, cur: i, sp: Math.min(1, f / Math.max(0.2, 1 - HOLD / weights[i])) };
      }
      t += len;
      if (u <= t + TRANS) {
        const g = (u - t) / TRANS;
        op[i] = 1 - smooth(0.04, 0.5, g);
        op[i + 1] = smooth(0.5, 0.96, g);
        const yaw = reduced ? -18 : YAW_L - (360 - (YAW_R - YAW_L)) * easeIO(g);
        // the old screen holds its last frame until it turns away; the new one starts from its first
        return { screen: g < 0.5 ? i : i + 1, yaw, op, cur: g < 0.5 ? i : i + 1, sp: g < 0.5 ? 1 : 0 };
      }
      t += TRANS;
    }
  }

  function progress() {
    const r = section.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - innerHeight));
  }

  let shownCur = -1, drawnScreen = -1, drawnT = -1;
  function render(p) {
    const s = timeline(p);
    if (laptop) {
      laptop.setYaw(s.yaw);
      // The screen content is scrubbed by scroll: its time is the scroll progress through this project,
      // spread over the drawing's own duration (see js/mockups.js). Redraw only while it can be seen and has changed.
      if (Math.cos(s.yaw * Math.PI / 180) > -0.15) {
        const mock = MOCKS[s.screen % MOCKS.length], t = s.sp * (mock.duration || 10);
        if (s.screen !== drawnScreen || Math.abs(t - drawnT) > 1e-4) {
          mock(sctx, t); laptop.screenChanged(); drawnScreen = s.screen; drawnT = t;
        }
      }
      laptop.render();
    }
    projects.forEach((el, i) => {
      const o = s.op[i];
      el.style.opacity = o.toFixed(3);
      el.style.visibility = o < 0.02 ? 'hidden' : 'visible';
      el.style.transform = `translateY(${((1 - o) * (i < s.cur ? -14 : 14)).toFixed(1)}px)`;
      el.setAttribute('aria-hidden', o < 0.5 ? 'true' : 'false');
    });
    if (s.cur !== shownCur) {
      countEl.textContent = `0${s.cur + 1} / 0${N}`;
      ticks.forEach((t, i) => t.classList.toggle('on', i === s.cur));
      shownCur = s.cur;
    }
  }

  /* ---------- loop: runs only while the scroll position is still catching up ---------- */
  let shown = progress(), onscreen = false, raf = 0, last = 0;
  function frame(now) {
    raf = 0;
    const dt = Math.min((now - last) / 1000 || 0, 0.1); last = now;
    const target = progress();
    shown += (target - shown) * (reduced ? 1 : 1 - Math.exp(-dt * 9));
    if (Math.abs(target - shown) < 1e-4) shown = target;
    render(shown);
    if (shown !== target && onscreen) raf = requestAnimationFrame(frame);   // settled: stop, nothing moves by itself
  }
  const start = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  addEventListener('scroll', () => { if (onscreen) start(); }, { passive: true });
  new IntersectionObserver(([e]) => { onscreen = e.isIntersecting; if (onscreen) start(); }, { rootMargin: '200px 0px' }).observe(section);
  render(shown);
}
