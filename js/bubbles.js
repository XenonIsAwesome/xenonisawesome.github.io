/* Bubbles: a uniform background with the portrait hidden behind it. Every bubble is a
   window onto the photo, so the picture only shows where bubbles are. Bubbles are spawned
   on the person, grow, rise with a small wobble, then shrink away. All values are
   normalised to the canvas width, so resizing needs no re-layout. */
(() => {
  const canvas = document.getElementById('bubbles');
  const ctx = canvas.getContext('2d');
  const photo = new Image();
  photo.src = 'assets/portrait.webp';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const DEFAULTS = {
    cover: 3.5,       // bubble area as a share of the person's area
    minR: 0.02,      // smallest radius (fraction of width)
    spanR: 0.0475,      // extra radius range on top of minR
    skew: 6,        // higher = more small bubbles, fewer big ones
    spacing: 0.52,    // 0 = bubbles may overlap freely, 1 = they keep apart
    tempo: 1,         // overall speed of time
    life: 1,          // lifetime multiplier (applies to new bubbles)
    rise: 0.9,          // how fast bubbles rise
    wobble: 0,        // sideways wobble size
    rim: 0.12,         // rim opacity
    highlight: 0,  // highlight opacity
    bright: 1,        // photo brightness
    sat: 1            // photo saturation
  };
  const P = Object.assign({}, DEFAULTS);
  window.bubbleTuner = { P, DEFAULTS, reinit: () => { if (mask) { init(); if (still) draw(); } }, redraw: () => { if (still && mask) draw(); } };
  let mask, maskN = 160, personShare = 0, bubbles = [], drops = [], W = 0, last = 0;
  const POP_T = 0.28;            // seconds a popping bubble takes to burst

  const rand = (a, b) => a + Math.random() * (b - a);
  const radius = () => P.minR + P.spanR * Math.pow(Math.random(), P.skew);
  const ease = t => 1 - Math.pow(1 - t, 3);

  function buildMask() {
    const c = document.createElement('canvas'); c.width = c.height = maskN;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(photo, 0, 0, maskN, maskN);
    const d = g.getImageData(0, 0, maskN, maskN).data;
    mask = new Uint8Array(maskN * maskN);
    let n = 0;
    for (let i = 0; i < mask.length; i++) { mask[i] = d[i * 4 + 3] > 128 ? 1 : 0; n += mask[i]; }
    personShare = n / mask.length;
  }
  const onPerson = (x, y) => x >= 0 && y >= 0 && x < 1 && y < 1 && mask[(y * maskN | 0) * maskN + (x * maskN | 0)] === 1;

  function spawn(b, age) {
    b.r = radius();
    let placed = false;
    for (let tries = 0; tries < 24; tries++) {
      b.x = Math.random(); b.y = Math.random();
      // the frame cuts the right shoulder: thin the bubbles out toward that edge instead of a hard cut
      if (Math.random() > Math.min(1, (1 - b.x) / 0.2)) continue;
      // keep the bubble on the person and inside the frame, so none is an empty ring or cut flat by the edge
      const k = b.r * 0.8;
      if (b.x < b.r || b.y < b.r || b.x > 1 - b.r || b.y > 1 - b.r || !onPerson(b.x, b.y)) continue;
      let miss = 0;
      for (const [ox, oy] of [[k, 0], [-k, 0], [0, k], [0, -k]]) if (!onPerson(b.x + ox, b.y + oy)) miss++;
      if (miss > 1) continue;
      let ok = true;
      for (const o of bubbles) {
        if (o === b) continue;
        const dx = o.x - b.x, dy = o.y - b.y, m = (o.r + b.r) * P.spacing;
        if (dx * dx + dy * dy < m * m) { ok = false; break; }
      }
      if (ok) { placed = true; break; }
    }
    b.life = placed ? rand(9, 20) * P.life : 0.3;   // no free spot found: stay hidden and try again soon
    if (!placed) b.r = 0;
    b.age = age === undefined ? 0 : age;
    b.rise = 0.0012 + b.r * 0.06;                 // bigger bubbles rise faster
    b.amp = rand(0.004, 0.012); b.freq = rand(0.5, 1.2); b.phase = rand(0, 6.28);
    b.x0 = b.x; b.y0 = b.y;
  }

  function init() {
    let e2 = 0; for (let i = 0; i < 400; i++) { const r = radius(); e2 += r * r; } e2 /= 400;
    const n = Math.round(P.cover * personShare / (Math.PI * e2));
    bubbles = [];
    for (let i = 0; i < n; i++) { const b = {}; bubbles.push(b); spawn(b, rand(0, 1) * 12); }
  }

  const env = b => {
    const t = Math.min(b.age / b.life, 1);
    return t < 0.2 ? ease(t / 0.2) : t > 0.88 ? 1 - ease((t - 0.88) / 0.12) : 1;
  };
  const pos = b => [b.x0 + Math.sin(b.phase + b.age * b.freq) * b.amp * P.wobble, b.y0 - b.rise * P.rise * b.age];

  function draw() {
    const w = canvas.width, S = w;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, w);
    ctx.fillStyle = '#000';
    ctx.beginPath();
    const live = [];
    for (const b of bubbles) {
      const r = b.r * env(b) * S; if (r < 0.4) continue;
      const [x, y] = pos(b);
      ctx.moveTo(x * S + r, y * S); ctx.arc(x * S, y * S, r, 0, 6.2832);
      live.push([x * S, y * S, r]);
    }
    ctx.fill();
    // bursting bubbles swell a little and fade; their droplets fly outward. Each is a small window onto the photo too.
    const bursts = [];
    for (const b of bubbles) {
      if (b.pop === undefined) continue;
      const t = b.pop / POP_T, r = b.pr * S * (1 + 0.3 * ease(t)), a = 1 - t;
      ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(b.px * S, b.py * S, r, 0, 6.2832); ctx.fill();
      bursts.push([b.px * S, b.py * S, r, a]);
    }
    for (const d of drops) {
      ctx.globalAlpha = 1 - d.age / d.life; ctx.beginPath(); ctx.arc(d.x * S, d.y * S, d.r * S, 0, 6.2832); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-in';       // keep the photo only inside the bubbles
    ctx.filter = `brightness(${P.bright}) saturate(${P.sat})`;
    ctx.drawImage(photo, 0, 0, w, w);
    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'source-over';
    const lw = Math.max(1, S / 840);
    ctx.lineWidth = lw; ctx.strokeStyle = `rgba(232,238,244,${P.rim})`;
    ctx.beginPath();
    for (const [x, y, r] of live) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 6.2832); }
    ctx.stroke();
    for (const [x, y, r, a] of bursts) {            // a thin ring that expands as the bubble bursts
      ctx.lineWidth = lw; ctx.strokeStyle = `rgba(232,238,244,${0.5 * a})`;
      ctx.beginPath(); ctx.arc(x, y, r * 1.08, 0, 6.2832); ctx.stroke();
    }
    ctx.lineWidth = lw * 1.5; ctx.strokeStyle = `rgba(255,255,255,${P.highlight})`;
    ctx.beginPath();
    for (const [x, y, r] of live) { if (r > 7 * lw) { ctx.moveTo(x + Math.cos(3.5) * r * 0.74, y + Math.sin(3.5) * r * 0.74); ctx.arc(x, y, r * 0.74, 3.5, 4.3); } }
    ctx.stroke();
  }

  function frame(ts) {
    const real = Math.min((ts - last) / 1000 || 0, 0.1), dt = real * P.tempo; last = ts;
    for (const b of bubbles) {
      if (b.pop !== undefined) {
        b.pop += real;
        if (b.pop >= POP_T) { delete b.pop; b.r = 0; b.age = 0; b.life = rand(0.8, 2.4); }   // pause, then re-form elsewhere
        continue;
      }
      b.age += dt; if (b.age >= b.life) spawn(b);
    }
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i]; d.age += real;
      if (d.age >= d.life) { drops.splice(i, 1); continue; }
      const k = Math.exp(-5 * real); d.vx *= k; d.vy *= k; d.x += d.vx * real; d.y += d.vy * real;
    }
    draw();
    requestAnimationFrame(frame);
  }

  function size() {
    const css = canvas.getBoundingClientRect().width;
    W = Math.round(css * Math.min(devicePixelRatio || 1, 2));
    if (canvas.width !== W) { canvas.width = canvas.height = W; if (mask) draw(); }
  }

  // popping: tap or click pops every bubble within a small reach of the pointer (bubbles overlap,
  // so popping a single one would show nothing); hold and drag to pop a trail of them
  const REACH = 0.05;            // fraction of the canvas width
  function near(e, withPopping = false) {
    const rc = canvas.getBoundingClientRect(), nx = (e.clientX - rc.left) / rc.width, ny = (e.clientY - rc.top) / rc.height;
    const out = [];
    for (const b of bubbles) {
      if ((b.pop !== undefined && !withPopping) || b.r === 0) continue;
      const r = b.r * env(b); if (r < 0.002) continue;
      const [x, y] = pos(b);
      if (Math.hypot(x - nx, y - ny) < Math.max(REACH, r * 0.6)) out.push(b);
    }
    return out;
  }
  function pop(b) {
    [b.px, b.py] = pos(b); b.pr = b.r * env(b); b.pop = 0;
    for (let i = 0; i < 6; i++) {
      const a = rand(0, 6.2832), v = rand(0.06, 0.22);
      drops.push({ x: b.px + Math.cos(a) * b.pr * 0.8, y: b.py + Math.sin(a) * b.pr * 0.8, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: b.pr * rand(0.08, 0.2), age: 0, life: rand(0.3, 0.55) });
    }
  }
  window.__popNear = e => near(e).forEach(pop);    // handy for testing
  if (!still) {
    // On touch screens a drag scrolls the page. Pointer events fire before touch events, so pointerdown
    // records whether the finger landed on bubbles, and touchstart then cancels the scroll for that
    // gesture only. A finger that lands on empty space still scrolls normally.
    let grabbed = false;
    canvas.addEventListener('pointerdown', e => {
      const touched = near(e, true);
      grabbed = touched.length > 0;
      touched.forEach(b => { if (b.pop === undefined) pop(b); });
    });
    canvas.addEventListener('touchstart', e => { if (grabbed) e.preventDefault(); }, { passive: false });
    addEventListener('pointerup', () => { grabbed = false; });
    addEventListener('pointercancel', () => { grabbed = false; });
    canvas.addEventListener('pointermove', e => {
      const hits = near(e);
      if (e.buttons & 1) hits.forEach(pop);
      canvas.style.cursor = hits.length ? 'pointer' : '';
    });
    canvas.addEventListener('pointerleave', () => { canvas.style.cursor = ''; });
  }

  photo.onload = () => {
    buildMask(); size(); init();
    new ResizeObserver(size).observe(canvas);
    if (still) draw(); else requestAnimationFrame(frame);
  };
})();
