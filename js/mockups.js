/* Animated screen content, one function per project (same order as the <article class="project"> blocks).
   Each draws one frame onto a 1280x750 canvas: draw(ctx, t) where t = seconds since this screen appeared.
   To make a project's screen, copy one of these and draw your UI; keep the loop under ~10s so it repeats. */
const W = 1280, H = 750;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => 0.5 - 0.5 * Math.cos(Math.PI * clamp(t));
const rr = (ctx, x, y, w, h, r, fill) => { ctx.beginPath(); ctx.roundRect(x, y, Math.max(0, w), h, r); ctx.fillStyle = fill; ctx.fill(); };
const alt = (t, period) => { const p = (t % (period * 2)) / period; return p < 1 ? p : 2 - p; };   // 0..1..0

/* 1: Perusal. Real app chrome (its dark theme), skeletons where code and text would be.
   0-10s   the app: Home, open a review, filter files, batches in split panes, commit graph,
           an inline thread + draft, the command palette
   10-14s  a GitHub pull request with the browser extension's "Open in Perusal" button, which gets clicked */
const PC = {
  bg: '#0d1117', surf: '#161b22', border: '#30363d', fg: '#e6edf3', muted: '#8d96a0', accent: '#2f81f7', hover: '#1c2128',
  add: '#12261e', del: '#2d1517', addW: '#1f6f43', delW: '#8e2a2f', ok: '#3fb950', bad: '#f85149', warn: '#d29922', ai: '#a371f7', deep: '#010409'
};
const SANS = '"Instrument Sans", system-ui, sans-serif';
const LOOP = 14.8;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ez = (t, a, b) => ease(seg(t, a, b));
const lerp = (a, b, k) => a + (b - a) * k;

function txt(ctx, s, x, y, size, color, weight = 500, align = 'left') {
  ctx.font = `${weight} ${size}px ${SANS}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y); ctx.textAlign = 'left';
}
/* skeleton bar with a soft shimmer that travels across the screen */
const SK_A = [33, 40, 49], SK_B = [58, 68, 80];
function skel(ctx, x, y, w, h, t, tone = 0) {
  if (w < 1) return;
  const k = Math.pow(0.5 + 0.5 * Math.sin((x * 0.8 + y * 0.6) / 150 - t * 2.4), 5) * 0.55 + (tone ? 0.12 : 0);
  const c = SK_A.map((v, i) => (v + (SK_B[i] - v) * k) | 0);
  ctx.beginPath(); ctx.roundRect(x, y, w, h, Math.min(h / 2, 8)); ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; ctx.fill();
}
function ring(ctx, x, y, r, color, w = 3) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.lineWidth = w; ctx.strokeStyle = color; ctx.stroke(); }
function dot(ctx, x, y, r, color) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = color; ctx.fill(); }
function line(ctx, x1, y1, x2, y2, color, w = 2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineWidth = w; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.stroke(); }
function box(ctx, x, y, w, h, r, fill, stroke) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = 1.5; ctx.strokeStyle = stroke; ctx.stroke(); }
}
function chevron(ctx, cx, cy, s, dir, color) {
  ctx.beginPath(); ctx.moveTo(cx - dir * s * .4, cy - s * .6); ctx.lineTo(cx + dir * s * .4, cy); ctx.lineTo(cx - dir * s * .4, cy + s * .6);
  ctx.lineWidth = 3; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
}
function eye(ctx, cx, cy, s, color, filled) {
  ctx.beginPath(); ctx.ellipse(cx, cy, s, s * .62, 0, 0, 7); ctx.lineWidth = 2.5; ctx.strokeStyle = color; ctx.stroke();
  dot(ctx, cx, cy, s * .32, filled ? color : 'rgba(0,0,0,0)'); if (!filled) ring(ctx, cx, cy, s * .32, color, 2);
}
function bubble(ctx, cx, cy, s, color) {
  box(ctx, cx - s, cy - s * .8, s * 2, s * 1.4, 5, null, color);
  ctx.beginPath(); ctx.moveTo(cx - s * .5, cy + s * .55); ctx.lineTo(cx - s * .6, cy + s * 1.05); ctx.lineTo(cx, cy + s * .55); ctx.lineWidth = 2.5; ctx.strokeStyle = color; ctx.stroke();
}
function mag(ctx, cx, cy, r, color) { ring(ctx, cx, cy, r, color, 3); line(ctx, cx + r * .7, cy + r * .7, cx + r * 1.5, cy + r * 1.5, color, 3.5); }
function sparkle(ctx, cx, cy, s, color) {
  ctx.beginPath(); ctx.moveTo(cx, cy - s); ctx.quadraticCurveTo(cx, cy, cx + s, cy); ctx.quadraticCurveTo(cx, cy, cx, cy + s); ctx.quadraticCurveTo(cx, cy, cx - s, cy); ctx.quadraticCurveTo(cx, cy, cx, cy - s);
  ctx.fillStyle = color; ctx.fill();
}
/* Perusal's own app icon: a lens over changed lines */
function lens(ctx, cx, cy, r) {
  line(ctx, cx + r * .72, cy + r * .72, cx + r * 1.5, cy + r * 1.5, '#fff', r * .4);
  dot(ctx, cx, cy, r, '#0f172a');
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
  box(ctx, cx - r * .8, cy - r * .62, r * 1.5, r * .36, r * .18, '#fca5a5'); box(ctx, cx - r * .8, cy - r * .2, r * 1.25, r * .36, r * .18, '#4ade80'); box(ctx, cx - r * .8, cy + r * .22, r * .85, r * .36, r * .18, '#4ade80');
  ctx.restore(); ring(ctx, cx, cy, r, '#fff', r * .24);
}
function cursor(ctx, x, y, press) {
  ctx.save(); ctx.translate(x, y); ctx.scale(press ? .9 : 1, press ? .9 : 1);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 30); ctx.lineTo(8, 23); ctx.lineTo(14, 36); ctx.lineTo(20, 33); ctx.lineTo(14, 21); ctx.lineTo(24, 21); ctx.closePath();
  ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#111'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
}

/* ---------- the Perusal app, drawn from screenshots of the real thing ----------
   Everything is drawn in the app's own 1440x844 window coordinates and scaled to the 1280x750 screen.
   Chrome is real (tabs, buttons, panels, headings, key hints); code, names and prose are skeletons. */
const UI = '"Instrument Sans", system-ui, sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, monospace';
const AP = { win: '#0d1117', panel: '#161b22', line: '#30363d', hover: '#1c2128', sel: '#19273c', selLine: '#163055', chip: '#1a2940',
  add: '#12261e', addGut: '#194e32', del: '#2d1517', delGut: '#5a2328', green: '#238636', blue: '#2f81f7', key: '#21262d' };

function t2(ctx, s, x, y, size, color, weight = 400, align = 'left', mono = false) {
  ctx.font = `${weight} ${size}px ${mono ? MONO : UI}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); ctx.textAlign = 'left';
}
function gear(ctx, x, y, r, c) { ring(ctx, x, y, r, c, 3); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; line(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(a) * (r + 4), y + Math.sin(a) * (r + 4), c, 3); } }
function refresh(ctx, x, y, r, c) { ctx.beginPath(); ctx.arc(x, y, r, 0.6, 5.6); ctx.lineWidth = 2.4; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.stroke(); line(ctx, x + r * .55, y - r * 1.05, x + r * 1.2, y - r * .35, c, 2.4); }
function homeIcon(ctx, x, y, s, c) { ctx.beginPath(); ctx.moveTo(x - s, y + 1); ctx.lineTo(x, y - s); ctx.lineTo(x + s, y + 1); ctx.lineTo(x + s * .7, y + 1); ctx.lineTo(x + s * .7, y + s); ctx.lineTo(x - s * .7, y + s); ctx.lineTo(x - s * .7, y + 1); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); }
function copyIcon(ctx, x, y, c) { box(ctx, x - 6, y - 8, 12, 14, 2, null, c); box(ctx, x - 3, y - 5, 12, 14, 2, AP.win, c); }
function dots5(ctx, x, y, t, mix) { for (let i = 0; i < 5; i++) box(ctx, x + i * 9, y, 7, 7, 3.5, i < mix ? '#3fb950' : '#f85149'); }
function keycap(ctx, x, y, key, label) {
  ctx.font = `500 12px ${UI}`; const kw = Math.max(18, ctx.measureText(key).width + 12);
  box(ctx, x, y - 10, kw, 20, 4, AP.key, AP.line); t2(ctx, key, x + kw / 2, y, 12, '#e6edf3', 500, 'center');
  t2(ctx, label, x + kw + 6, y, 12, '#8d96a0', 400); ctx.font = `400 12px ${UI}`; return x + kw + 6 + ctx.measureText(label).width + 14;
}
function tabsBar(ctx, t, review) {
  ctx.fillStyle = AP.panel; ctx.fillRect(0, 0, 1440, 36); line(ctx, 0, 36, 1440, 36, AP.line, 1);
  const act = review < .5;
  box(ctx, 0, 0, 86, 36, 0, act ? AP.win : null); homeIcon(ctx, 18, 18, 7, act ? AP.blue : '#8d96a0'); t2(ctx, 'Home', 40, 18, 14, act ? '#e6edf3' : '#8d96a0', 500);
  if (act) line(ctx, 0, 35, 86, 35, AP.blue, 2);
  if (review > 0) { ctx.save(); ctx.globalAlpha = review; box(ctx, 86, 0, 190, 36, 0, review >= .5 ? AP.win : null); dot(ctx, 106, 18, 4.5, '#3fb950'); skel(ctx, 120, 12, 106, 12, t); t2(ctx, '×', 256, 17, 18, '#8d96a0', 300, 'center'); if (review >= .5) line(ctx, 86, 35, 276, 35, AP.blue, 2); ctx.restore(); }
  line(ctx, 1318, 25, 1328, 25, '#c9d1d9', 1.6); box(ctx, 1364, 13, 10, 10, 1, null, '#c9d1d9'); t2(ctx, '×', 1410, 17, 18, '#c9d1d9', 300, 'center');
}

/* the real Home screen, with skeletons where reviews would be listed */
function homeScreen(ctx, t) {
  ctx.fillStyle = AP.win; ctx.fillRect(0, 37, 1440, 807);
  ctx.fillStyle = AP.panel; ctx.fillRect(0, 37, 1440, 52); line(ctx, 0, 89, 1440, 89, AP.line, 1);
  lens(ctx, 22, 62, 12); t2(ctx, 'Perusal', 50, 63, 19, '#e6edf3', 500); t2(ctx, 'Review pull requests and merge requests, one batch at a time', 122, 63, 14, '#8d96a0');
  box(ctx, 1408, 50, 30, 30, 6, AP.hover, AP.line); gear(ctx, 1423, 65, 6, '#c9d1d9');
  // left card
  box(ctx, 102, 113, 735, 762, 8, AP.win, AP.line);
  ring(ctx, 132, 138, 7, '#8d96a0', 2.2); t2(ctx, 'Recent reviews', 148, 138, 15, '#8d96a0', 500); box(ctx, 255, 129, 20, 20, 10, AP.key); t2(ctx, '0', 265, 139, 11, '#8d96a0', 500, 'center');
  bubble(ctx, 308, 137, 7, AP.blue); t2(ctx, 'My reviews', 324, 138, 15, '#e6edf3', 500); line(ctx, 287, 162, 406, 162, AP.blue, 2.5); line(ctx, 103, 163, 836, 163, AP.line, 1);
  box(ctx, 119, 172, 702, 36, 8, AP.win, AP.line); mag(ctx, 140, 189, 5, '#8d96a0'); t2(ctx, 'Search text, or author: assignee: label: is:draft', 156, 190, 14, '#6e7681');
  ['Author', 'Assignee', 'Label'].forEach((l, i) => { box(ctx, 119 + i * 138, 215, 130, 32, 6, AP.win, AP.line); t2(ctx, l, 132 + i * 138, 231, 14, '#c9d1d9', 500); chevron(ctx, 232 + i * 138, 231, 5, 0, '#8d96a0'); });
  box(ctx, 533, 217, 185, 28, 14, AP.win, AP.line); box(ctx, 540, 226, 11, 11, 2, null, '#8d96a0'); t2(ctx, 'Assigned to me as reviewer', 558, 231, 12, '#8d96a0');
  refresh(ctx, 806, 231, 6, '#8d96a0');
  t2(ctx, 'Remote', 119, 269, 12, '#8d96a0'); [['All', 170, 41, 1], ['GitHub', 219, 64, 0], ['GitLab', 291, 61, 0]].forEach(([l, x, w, on]) => { box(ctx, x, 256, w, 26, 13, on ? AP.chip : null, on ? AP.blue : AP.line); t2(ctx, l, x + w / 2, 269, 12, on ? '#e6edf3' : '#8d96a0', 500, 'center'); });
  t2(ctx, 'State', 378, 269, 12, '#8d96a0'); [['Open', 415, 56, 1], ['Merged', 479, 69, 0], ['Closed', 556, 63, 0], ['All', 627, 41, 0]].forEach(([l, x, w, on]) => { box(ctx, x, 256, w, 26, 13, on ? AP.chip : null, on ? AP.blue : AP.line); t2(ctx, l, x + w / 2, 269, 12, on ? '#e6edf3' : '#8d96a0', 500, 'center'); });
  line(ctx, 103, 291, 836, 291, AP.line, 1);
  const sel = t > 1.15 ? 0 : -1;
  for (let i = 0; i < 8; i++) {
    const y = 304 + i * 66; if (i === sel) box(ctx, 110, y - 6, 719, 60, 8, AP.hover);
    dot(ctx, 138, y + 24, 12, i % 3 === 2 ? '#fc6d26' : '#e6edf3');
    skel(ctx, 166, y + 8, 300 + (i * 53) % 180, 15, t); skel(ctx, 166, y + 31, 170 + (i * 37) % 90, 10, t, 1);
    box(ctx, 720, y + 12, 78, 26, 13, null, i % 2 ? AP.blue : '#3fb950'); skel(ctx, 700 - 60, y + 22, 40, 8, t, 1);
  }
  // right card: open a review
  box(ctx, 862, 113, 480, 762, 8, AP.win, AP.line); t2(ctx, 'Open a review', 879, 138, 15, '#e6edf3', 500); line(ctx, 863, 162, 1341, 162, AP.line, 1);
  ring(ctx, 892, 182, 6, AP.blue, 2); t2(ctx, 'Pull / merge request', 908, 182, 14, '#e6edf3', 500); line(ctx, 872, 203, 1048, 203, AP.blue, 2.5);
  box(ctx, 1061, 174, 14, 11, 2, null, '#8d96a0'); t2(ctx, 'Local branch', 1085, 182, 14, '#8d96a0', 500); mag(ctx, 1198, 181, 4, '#8d96a0'); t2(ctx, 'Browse remote', 1214, 182, 14, '#8d96a0', 500);
  t2(ctx, 'URL', 879, 232, 14, '#c9d1d9', 500);
  box(ctx, 879, 247, 446, 36, 7, AP.win, AP.blue);
  const url = 'https://github.com/owner/repo/pull/40', n = Math.floor(url.length * ez(t, .25, 1.0));
  t2(ctx, n ? url.slice(0, n) : 'https://github.com/owner/repo/pull/123', 893, 266, 14, n ? '#e6edf3' : '#6e7681');
  skel(ctx, 879, 299, 400, 9, t, 1); skel(ctx, 879, 316, 220, 9, t, 1);
  const pr = t > 1.35 && t < 1.55;
  box(ctx, 879, 346, 446, 30, 6, pr ? '#1a7f37' : AP.green); t2(ctx, 'Open review', 1102, 361, 14, '#fff', 600, 'center');
}

/* one diff: unified or split, skeleton lines on the app's real add/remove colours */
const DKIND = ['c', 'c', 'd', 'a', 'a', 'a', 'c', 'c', 'c', 'd', 'a', 'a', 'c', 'c', 'a', 'a', 'a', 'a', 'c', 'c', 'd', 'a', 'c', 'c', 'c', 'a', 'a', 'c'];
function diffView(ctx, x, y, w, h, t, o) {
  const lh = 24, split = o.split;
  const col = (cx, cw, side) => {
    let yy = y; let n = 1;
    DKIND.forEach((k, i) => {
      if (yy + lh > y + h) return;
      const show = !split || (side === 'old' ? k !== 'a' : k !== 'd');
      const isAdd = k === 'a', isDel = k === 'd';
      const bg = !show ? null : isAdd ? AP.add : isDel ? AP.del : null;
      if (split && !show) { ctx.fillStyle = '#0a0e13'; ctx.fillRect(cx, yy, cw, lh); }
      else if (bg) { ctx.fillStyle = bg; ctx.fillRect(cx, yy, cw, lh); }
      const gutW = split ? 44 : 88;
      ctx.fillStyle = show ? (isAdd ? AP.addGut : isDel ? AP.delGut : AP.panel) : '#0a0e13'; ctx.fillRect(cx, yy, gutW, lh);
      if (show) {
        skel(ctx, cx + 8, yy + 8, 24, 8, t, 1); if (!split) skel(ctx, cx + 50, yy + 8, 24, 8, t, 1);
        if (isAdd || isDel) t2(ctx, isAdd ? '+' : '−', cx + gutW + 10, yy + lh / 2, 14, isAdd ? '#3fb950' : '#f85149', 600, 'left', true);
        const cwid = (cw - gutW - 60) * (0.35 + ((i * 37) % 55) / 100);
        skel(ctx, cx + gutW + 28 + (i % 4 === 3 ? 26 : 0), yy + 7, cwid, 10, t, isAdd || isDel ? 1 : 0);
      }
      if (o.sel === i && (!split || side === 'new')) { ctx.fillStyle = 'rgba(47,129,247,.28)'; ctx.fillRect(cx, yy, cw, lh); ctx.fillStyle = AP.blue; ctx.fillRect(cx, yy, 3, lh); }
      yy += lh;
      if (o.thread && i === o.threadAt && side === 'new' && !split) { /* thread card is drawn by the caller */ }
    });
  };
  if (!split) col(x, w, 'new');
  else { col(x, w / 2 - 1, 'old'); line(ctx, x + w / 2, y, x + w / 2, y + h, AP.line, 1.5); col(x + w / 2 + 1, w / 2 - 1, 'new'); }
}

function reviewScreen(ctx, t, T) {
  ctx.fillStyle = AP.win; ctx.fillRect(0, 37, 1440, 807);
  // header
  ctx.fillStyle = AP.panel; ctx.fillRect(0, 37, 1440, 52); line(ctx, 0, 89, 1440, 89, AP.line, 1);
  homeIcon(ctx, 13, 63, 7, '#c9d1d9'); skel(ctx, 49, 55, 190, 17, t); box(ctx, 242, 55, 18, 16, 3, null, '#8d96a0');
  box(ctx, 1235, 48, 30, 30, 6, null, AP.line); refresh(ctx, 1250, 63, 6, '#e6edf3');
  box(ctx, 1277, 48, 109, 30, 6, null, AP.line); sparkle(ctx, 1298, 63, 8, '#e6edf3'); t2(ctx, 'AI review', 1316, 63, 14, '#e6edf3', 500);
  gear(ctx, 1412, 63, 6, '#e6edf3');
  // progress strip
  const kept = T.kept;
  t2(ctx, `0 / ${kept} files viewed`, 16, 109, 14, '#c9d1d9'); box(ctx, 190, 104, 1060, 8, 4, AP.line); t2(ctx, '0%', 1268, 109, 14, '#8d96a0'); t2(ctx, 'Batch 1 of ' + kept, 1306, 109, 14, '#8d96a0');
  // filter bar
  const foc = T.filterOn; box(ctx, 14, 138, 1196, 34, 8, AP.panel, foc ? AP.blue : AP.line); mag(ctx, 32, 154, 5, '#8d96a0');
  if (T.query) { t2(ctx, T.query, 50, 155, 14, '#e6edf3', 500, 'left', true); if (foc) t2(ctx, '×', 1190, 154, 18, '#8d96a0', 300, 'center'); }
  else t2(ctx, 'Filter: additions > 50 && !viewed  ·  ai, comments > 0, status == "added"', 50, 155, 14, '#8d96a0', 400, 'left', true);
  sparkle(ctx, 1236, 155, 8, '#c9d1d9'); line(ctx, 1268, 156, 1281, 156, '#c9d1d9', 2); line(ctx, 1312, 150, 1327, 150, '#c9d1d9', 2); line(ctx, 1312, 155, 1322, 155, '#c9d1d9', 2); line(ctx, 1312, 160, 1319, 160, '#c9d1d9', 2); t2(ctx, 'Sort', 1335, 155, 14, '#c9d1d9', 500); box(ctx, 1405, 147, 10, 15, 2, '#c9d1d9');
  line(ctx, 0, 183, 1440, 183, AP.line, 1);

  // ---- files panel ----
  ctx.fillStyle = AP.panel; ctx.fillRect(0, 184, 365, 628); line(ctx, 365, 184, 365, 812, AP.line, 2);
  t2(ctx, 'Files', 16, 206, 15, '#e6edf3', 500); box(ctx, 58, 197, 24, 20, 10, AP.key); t2(ctx, String(kept), 70, 207, 12, '#c9d1d9', 500, 'center');
  box(ctx, 245, 191, 67, 30, 6, AP.win, AP.line); box(ctx, 247, 193, 31, 26, 5, AP.key); box(ctx, 257, 202, 12, 3, 1, '#e6edf3'); box(ctx, 257, 208, 12, 3, 1, '#e6edf3'); box(ctx, 288, 202, 8, 3, 1, '#c9d1d9'); box(ctx, 292, 208, 8, 3, 1, '#c9d1d9'); chevron(ctx, 335, 206, 6, -1, '#8d96a0');
  line(ctx, 0, 229, 365, 229, AP.line, 1);
  let fy = 232;
  if (T.scope > 0) { ctx.save(); ctx.globalAlpha = T.scope; box(ctx, 0, 232, 365, 40, 0, AP.chip); line(ctx, 0, 272, 365, 272, AP.line, 1); ring(ctx, 14, 252, 5, AP.blue, 2); t2(ctx, 'Only commit', 36, 252, 14, '#e6edf3', 500); skel(ctx, 124, 246, 56, 12, t); t2(ctx, `· ${kept} files`, 188, 252, 14, '#c9d1d9'); t2(ctx, '×', 335, 251, 20, '#8d96a0', 300, 'center'); ctx.restore(); fy = 232 + 42 * T.scope; }
  else { t2(ctx, 'Ctrl+click or Shift+click files to review them together', 16, 243, 12, '#8d96a0'); line(ctx, 0, 258, 365, 258, AP.line, 1); fy = 262; }
  const kinds = ['M', 'M', 'A', 'A', 'A', 'M', 'A', 'A', 'A', 'M', 'A', 'A', 'A', 'M', 'A', 'A'], mixes = [5, 5, 5, 5, 4, 5, 5, 5, 5, 3, 5, 5, 4, 5, 5, 5];
  for (let i = 0; i < kinds.length; i++) {
    const kf = T.rowKeep(i); if (kf < .03) continue;
    ctx.save(); ctx.globalAlpha *= kf; ctx.translate(14, 0);
    if (i === T.rowSel) box(ctx, -14, fy, 364, 30, 0, AP.sel);
    box(ctx, 0, fy + 8, 14, 14, 3, kinds[i] === 'M' ? 'rgba(210,153,34,.22)' : 'rgba(63,185,80,.22)'); t2(ctx, kinds[i], 7, fy + 15, 11, kinds[i] === 'M' ? '#d29922' : '#3fb950', 700, 'center');
    skel(ctx, 24, fy + 9, 70 + (i * 41) % 100, 12, t); skel(ctx, 24 + 70 + (i * 41) % 100 + 6, fy + 9, 40 + (i * 29) % 50, 12, t, 1);
    box(ctx, 226, fy + 10, 22, 8, 4, 'rgba(63,185,80,.5)'); box(ctx, 252, fy + 10, 12, 8, 4, 'rgba(248,81,73,.5)'); dots5(ctx, 272, fy + 11, t, mixes[i]);
    ctx.restore(); fy += 30 * kf;
  }

  // ---- centre: file header + diff ----
  const CX = 367, CW = 750;
  ctx.fillStyle = AP.panel; ctx.fillRect(CX, 184, CW, 42); line(ctx, CX, 226, CX + CW, 226, AP.line, 1);
  skel(ctx, CX + 16, 198, 220, 15, t); skel(ctx, CX + 244, 198, 66, 15, t, 1); copyIcon(ctx, CX + 272, 205, '#8d96a0');
  box(ctx, CX + 616, 199, 26, 12, 6, 'rgba(63,185,80,.5)'); box(ctx, CX + 648, 199, 14, 12, 6, 'rgba(248,81,73,.5)'); dots5(ctx, CX + 676, 201, t, 5);
  const sheet = T.sheet, dh = 812 - 232 - 232 * sheet;
  diffView(ctx, CX, 232, CW, dh, t, { split: T.split, sel: T.selLine });
  if (T.thread > 0) {
    const ty = 232 + 24 * 5 + 2, th = 138 * T.thread; ctx.save(); ctx.beginPath(); ctx.rect(CX + 10, ty, CW - 20, th); ctx.clip(); ctx.globalAlpha = T.thread;
    box(ctx, CX + 100, ty + 4, CW - 200, 126, 8, AP.win, AP.line); dot(ctx, CX + 126, ty + 34, 13, '#3fb950'); skel(ctx, CX + 150, ty + 24, 110, 13, t); skel(ctx, CX + 150, ty + 44, 64, 9, t, 1);
    skel(ctx, CX + 124, ty + 66, CW - 280, 11, t); skel(ctx, CX + 124, ty + 86, (CW - 280) * .6, 11, t); t2(ctx, 'Draft', CX + CW - 150, ty + 34, 12, '#d29922', 600, 'center'); box(ctx, CX + CW - 180, ty + 24, 60, 20, 10, null, '#d29922');
    ctx.restore();
  }
  if (T.pill > 0) { ctx.save(); ctx.globalAlpha = T.pill; ctx.translate(0, 6 * (1 - T.pill));
    box(ctx, CX + 240, 232 + 24 * 4 - 40, 300, 34, 17, AP.win, AP.blue); skel(ctx, CX + 256, 232 + 24 * 4 - 28, 56, 10, t, 1); line(ctx, CX + 324, 232 + 24 * 4 - 34, CX + 324, 232 + 24 * 4 - 12, AP.line, 1);
    bubble(ctx, CX + 350, 232 + 24 * 4 - 24, 7, '#e6edf3'); t2(ctx, 'Comment', CX + 364, 232 + 24 * 4 - 23, 13, '#e6edf3', 500); sparkle(ctx, CX + 448, 232 + 24 * 4 - 23, 7, '#e6edf3'); t2(ctx, 'Ask AI', CX + 460, 232 + 24 * 4 - 23, 13, '#e6edf3', 500); t2(ctx, '×', CX + 524, 232 + 24 * 4 - 24, 18, '#8d96a0', 300, 'center'); ctx.restore(); }
  // comment editor sheet
  if (sheet > 0.01) {
    const sy = 812 - 232 * sheet; ctx.save(); ctx.beginPath(); ctx.rect(CX, 232, CW, 580); ctx.clip();
    ctx.fillStyle = AP.win; ctx.fillRect(CX, sy, CW, 232); line(ctx, CX, sy, CX + CW, sy, AP.blue, 2);
    bubble(ctx, CX + 20, sy + 26, 7, AP.blue); t2(ctx, 'Comment on', CX + 36, sy + 26, 14, '#e6edf3', 500); skel(ctx, CX + 124, sy + 20, 150, 12, t); t2(ctx, '×', CX + CW - 26, sy + 25, 20, '#c9d1d9', 300, 'center');
    t2(ctx, 'Write', CX + 24, sy + 58, 14, '#e6edf3', 500); line(ctx, CX + 12, sy + 74, CX + 78, sy + 74, AP.blue, 2); t2(ctx, 'Preview', CX + 88, sy + 58, 14, '#8d96a0', 500);
    ['B', 'I', '<>', '{}', '"', '≡', '⌁'].forEach((c, i) => t2(ctx, c, CX + 478 + i * 34, sy + 58, 14, '#c9d1d9', 600, 'center'));
    box(ctx, CX + 12, sy + 80, CW - 24, 114, 6, AP.win, T.typing ? AP.blue : AP.line);
    if (T.typing > 0) { skel(ctx, CX + 26, sy + 96, (CW - 70) * Math.min(1, T.typing * 2), 11, t); skel(ctx, CX + 26, sy + 118, (CW - 70) * .62 * Math.max(0, Math.min(1, T.typing * 2 - 1)), 11, t); }
    else t2(ctx, 'Write a comment. Markdown is supported: **bold**, `code`, lists, links, and suggestions.', CX + 26, sy + 98, 13, '#6e7681');
    t2(ctx, 'Ctrl+Enter saves a draft. Markdown and ```suggestion blocks are supported.', CX + 14, sy + 212, 12, '#8d96a0');
    box(ctx, CX + CW - 215, sy + 196, 94, 32, 6, null, AP.line); t2(ctx, '×  Cancel', CX + CW - 168, sy + 212, 13, '#e6edf3', 500, 'center');
    box(ctx, CX + CW - 112, sy + 196, 102, 32, 6, T.press ? '#1a7f37' : AP.green); t2(ctx, '✓  Add draft', CX + CW - 61, sy + 212, 13, '#fff', 600, 'center');
    ctx.restore();
  }
  // floating action bar
  if (sheet < 0.98) { ctx.save(); ctx.globalAlpha = 1 - sheet; ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 4;
    box(ctx, 558, 758, 368, 46, 8, AP.panel, AP.line); ctx.shadowBlur = 0;
    box(ctx, 572, 768, 28, 28, 6, AP.key, AP.line); chevron(ctx, 587, 782, 6, -1, '#e6edf3');
    box(ctx, 610, 768, 28, 28, 6, AP.green); chevron(ctx, 623, 782, 6, 1, '#fff');
    box(ctx, 648, 768, 28, 28, 6, AP.key, AP.line); eye(ctx, 662, 782, 8, '#e6edf3', false); line(ctx, 653, 790, 672, 774, '#e6edf3', 2);
    box(ctx, 686, 768, 28, 28, 6, AP.key, AP.line); bubble(ctx, 700, 781, 6, '#e6edf3'); line(ctx, 700, 777, 700, 785, '#e6edf3', 2);
    box(ctx, 733, 768, 28, 28, 6, AP.key, AP.line); box(ctx, 741, 776, 12, 12, 2, null, '#e6edf3');
    box(ctx, 779, 768, 133, 28, 6, AP.green); box(ctx, 790, 775, 14, 14, 3, null, '#fff'); t2(ctx, 'Finish review', 856, 782, 14, '#fff', 600, 'center'); ctx.restore(); }

  // ---- right panel ----
  const RX = 1122; ctx.fillStyle = AP.panel; ctx.fillRect(RX, 184, 318, 628); line(ctx, RX, 184, RX, 812, AP.line, 2);
  mag(ctx, RX + 22, 203, 4, AP.blue); t2(ctx, 'Review', RX + 40, 203, 14, '#e6edf3', 500); line(ctx, RX + 8, 223, RX + 98, 223, AP.blue, 2.5); sparkle(ctx, RX + 118, 203, 7, '#8d96a0'); t2(ctx, 'Ask AI', RX + 134, 203, 14, '#8d96a0', 500);
  line(ctx, RX, 224, RX + 318, 224, AP.line, 1);
  chevron(ctx, RX + 22, 245, 5, 0, '#8d96a0'); t2(ctx, 'Commits', RX + 38, 245, 14, '#e6edf3', 500); box(ctx, RX + 276, 235, 28, 20, 10, AP.key); t2(ctx, '14', RX + 290, 245, 11, '#c9d1d9', 500, 'center');
  line(ctx, RX + 17, 280, RX + 17, 520, AP.line, 2);
  for (let i = 0; i < 5; i++) {
    const y = 281 + i * 50, on = i === 0 && T.commitSel > 0;
    if (on) box(ctx, RX + 4, y - 8, 314, 46, 6, AP.hover);
    dot(ctx, RX + 17, y + 3, on ? 6.5 : 5, AP.blue);
    skel(ctx, RX + 32, y - 3, 150 + (i * 31) % 80, 12, t); dot(ctx, RX + 40, y + 26, 8, '#2ea043'); skel(ctx, RX + 54, y + 22, 40, 9, t, 1); skel(ctx, RX + 100, y + 22, 52, 9, t, 1);
  }
  line(ctx, RX, 528, RX + 318, 528, AP.line, 2);
  chevron(ctx, RX + 22, 551, 5, 0, '#8d96a0'); t2(ctx, 'Drafts', RX + 38, 551, 14, '#e6edf3', 500); box(ctx, RX + 276, 541, 28, 20, 10, AP.key); t2(ctx, String(T.drafts), RX + 290, 551, 11, '#c9d1d9', 500, 'center');
  if (T.drafts) { ctx.save(); ctx.globalAlpha = T.draftIn; ctx.translate(0, 10 * (1 - T.draftIn)); box(ctx, RX + 14, 574, 290, 84, 8, AP.win, AP.line); dot(ctx, RX + 38, 600, 11, '#3fb950'); skel(ctx, RX + 58, 593, 100, 11, t); skel(ctx, RX + 30, 622, 240, 10, t); skel(ctx, RX + 30, 640, 150, 10, t, 1); ctx.restore(); }
  else { t2(ctx, 'No drafts yet. Select lines (click, drag, or Shift', RX + 16, 599, 13, '#8d96a0'); t2(ctx, '+click) and use the Comment button.', RX + 16, 622, 13, '#8d96a0'); }

  // ---- footer: key hints ----
  ctx.fillStyle = AP.panel; ctx.fillRect(0, 812, 1440, 32); line(ctx, 0, 812, 1440, 812, AP.line, 1);
  let kx = 6; [['n/p', 'file'], ['v', 'viewed'], ['Enter', 'next'], ['/', 'filter'], ['c', 'comment'], ['a', 'ask AI'], ['f', 'finish'], ['u', 'split'], ['m', 'markdown'], ['t', 'tree'], ['g', 'group'], ['o', 'overview'], ['s', 'settings'], ['Esc', 'home']].forEach(([k, l]) => { kx = keycap(ctx, kx, 828, k, l); });
}

function commandPalette(ctx, a, t) {
  ctx.save(); ctx.globalAlpha = a; ctx.translate(0, -12 * (1 - a));
  ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 30; box(ctx, 443, 78, 558, 168, 10, AP.panel, AP.line); ctx.shadowBlur = 0;
  mag(ctx, 468, 102, 6, '#c9d1d9'); const cmd = 'split', cn = Math.floor(cmd.length * ez(t, 9.05, 9.5)); t2(ctx, cmd.slice(0, cn), 486, 103, 15, '#e6edf3', 400);
  line(ctx, 443, 126, 1001, 126, AP.line, 1);
  [['Unified / split diff', 'u', 1], ['Files panel: tree / list', 't', 0], ['Batched files in split panes / one column', 'w', 0]].forEach(([l, k, on], i) => {
    const y = 131 + i * 37; if (on) box(ctx, 446, y, 552, 36, 4, AP.chip);
    t2(ctx, l, 459, y + 18, 14, '#e6edf3', 400); box(ctx, 965, y + 8, 22, 20, 5, AP.key, AP.line); t2(ctx, k, 976, y + 18, 12, '#e6edf3', 500, 'center');
  });
  ctx.restore();
}

function appScene(ctx, t) {
  ctx.save(); ctx.scale(1280 / 1440, 1280 / 1440);
  ctx.fillStyle = AP.win; ctx.fillRect(0, 0, 1440, 844);
  const review = ez(t, 1.7, 2.2);
  // timeline of the review
  const filt = ez(t, 2.5, 3.5), collapse = ez(t, 3.6, 4.0), split = ez(t, 4.3, 4.6) > .5;
  const scope = ez(t, 5.9, 6.3), cs = seg(t, 5.3, 5.8) > 0 && t < 6.4 ? 1 : 0, collapse2 = ez(t, 6.1, 6.6);
  const selLine = t > 7.0 ? 4 : -1, pill = ez(t, 7.1, 7.4) * (1 - ez(t, 7.6, 7.8)), sheet = ez(t, 7.7, 8.1) * (1 - ez(t, 8.9, 9.2)), press = t > 8.75 && t < 8.95;
  const thread = ez(t, 9.1, 9.5), draftIn = ez(t, 9.2, 9.6);
  const keep1 = [1, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1], keep2 = [1, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0];
  const total = 16, kept1 = Math.round(lerp(total, 12, collapse)), kept2 = 8;
  const T = {
    kept: t > 6.4 ? kept2 : kept1, filterOn: t > 2.4 && t < 4.4, query: t > 2.5 ? 'additions > 50'.slice(0, Math.floor(14 * filt)) : '', scope,
    rowKeep: i => Math.min(keep1[i] ? 1 : 1 - collapse, keep2[i] ? 1 : 1 - collapse2), rowSel: 2,
    split, selLine, pill, sheet, typing: seg(t, 8.0, 8.7), press, thread: t > 9.0 ? thread : 0, drafts: t > 9.3 ? 1 : 0, draftIn, commitSel: cs
  };
  tabsBar(ctx, t, review);
  if (review < 1) { ctx.save(); ctx.globalAlpha = 1 - review; homeScreen(ctx, t); ctx.restore(); }
  if (review > 0) { ctx.save(); ctx.globalAlpha = review; reviewScreen(ctx, t, T); ctx.restore(); }
  const pal = ez(t, 9.7, 9.95) * (1 - ez(t, 10.15, 10.4));
  if (pal > .01) { ctx.fillStyle = `rgba(1,4,9,${.5 * pal})`; ctx.fillRect(0, 0, 1440, 844); commandPalette(ctx, pal, t); }
  ctx.restore();
}

/* a GitHub pull request page (dark) with the extension's floating button */
function prScene(ctx, t) {
  ctx.fillStyle = '#0d1117'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#010409'; ctx.fillRect(0, 0, W, 66); line(ctx, 0, 66, W, 66, '#21262d', 1.5);
  dot(ctx, 56, 33, 17, '#e6edf3'); skel(ctx, 92, 25, 230, 16, t); box(ctx, 540, 17, 320, 32, 8, null, '#30363d'); mag(ctx, 562, 33, 6, '#8d96a0');
  [1050, 1100, 1150, 1210].forEach(x => dot(ctx, x, 33, 14, '#21262d'));
  skel(ctx, 56, 96, 380, 16, t, 1);
  skel(ctx, 56, 130, 640, 34, t); skel(ctx, 716, 138, 80, 22, t, 1);
  box(ctx, 56, 188, 96, 34, 17, '#238636'); txt(ctx, 'Open', 104, 205, 18, '#fff', 600, 'center'); skel(ctx, 172, 198, 420, 14, t, 1);
  const tabs = [['Conversation', '4'], ['Commits', '7'], ['Checks', ''], ['Files changed', '12']];
  let tx = 56; tabs.forEach(([l, n], i) => {
    txt(ctx, l, tx, 262, 20, i === 0 ? '#e6edf3' : '#8d96a0', i === 0 ? 600 : 500); const wd = ctx.measureText(l).width;
    if (n) { box(ctx, tx + wd + 10, 250, 32, 24, 12, '#21262d'); txt(ctx, n, tx + wd + 26, 262, 14, '#8d96a0', 600, 'center'); tx += wd + 62; } else tx += wd + 34;
    if (i === 0) line(ctx, 56, 284, tx - 34, 284, '#f78166', 3.5);
  });
  line(ctx, 0, 286, W, 286, '#21262d', 1.5);
  // timeline
  line(ctx, 90, 330, 90, 690, '#30363d', 3);
  [[320, 190], [540, 120]].forEach(([y, h], i) => {
    dot(ctx, 90, y + 24, 18, i ? '#a371f7' : '#7a8cff');
    box(ctx, 130, y, 740, h, 10, '#0d1117', '#30363d'); box(ctx, 130, y, 740, 48, 10, '#161b22'); ctx.fillStyle = '#161b22'; ctx.fillRect(131, y + 30, 738, 18); line(ctx, 130, y + 48, 870, y + 48, '#30363d', 1.5);
    skel(ctx, 150, y + 17, 140, 14, t); skel(ctx, 306, y + 20, 80, 10, t, 1);
    for (let k = 0; k < (i ? 2 : 4); k++) skel(ctx, 150, y + 68 + k * 26, 660 - ((k * 97) % 280), 12, t, k % 2);
  });
  // sidebar
  [['Reviewers', 3], ['Assignees', 1], ['Labels', 2]].forEach(([l, n], i) => {
    const y = 330 + i * 120; txt(ctx, l, 930, y + 12, 17, '#8d96a0', 600);
    for (let k = 0; k < n; k++) skel(ctx, 930, y + 40 + k * 22, 120 + (k * 41) % 90, 12, t, 1);
    line(ctx, 930, y + 100, 1230, y + 100, '#21262d', 1.5);
  });
  // the extension's button: slides in bottom right, gets clicked
  const inn = ez(t, .5, 1.0), hover = ez(t, 2.6, 3.0), press = seg(t, 3.15, 3.3) * (1 - seg(t, 3.3, 3.5));
  const bx = W - 340, by = H - 96 - 10 * (1 - inn), sc = 1 - .05 * press;
  ctx.save(); ctx.globalAlpha = inn; ctx.translate(bx + 150, by + 30 - 3 * hover); ctx.scale(sc, sc); ctx.translate(-150, -30);
  ctx.shadowColor = 'rgba(67,56,202,.6)'; ctx.shadowBlur = 24 + 8 * hover; ctx.shadowOffsetY = 8;
  const g = ctx.createLinearGradient(0, 0, 300, 60); g.addColorStop(0, '#3b82f6'); g.addColorStop(1, '#4338ca');
  box(ctx, 0, 0, 300, 60, 30, g); ctx.shadowBlur = 0;
  box(ctx, 62, 16, 220, 28, 14, 'rgba(255,255,255,.18)');
  lens(ctx, 36, 28, 17); txt(ctx, 'Open in Perusal', 160, 31, 21, '#fff', 700, 'center');
  ctx.restore();
  const rp = seg(t, 3.2, 3.7);                 // click ripple
  if (rp > 0 && rp < 1) { ctx.save(); ctx.globalAlpha = (1 - rp) * .5; ring(ctx, bx + 150, by + 30, 40 + 120 * rp, '#fff', 3); ctx.restore(); }
  // cursor: from the page to the button
  const cm = ez(t, 1.4, 2.8), cx = lerp(820, bx + 190, cm), cy = lerp(430, by + 36, cm);
  if (t > 1.2) cursor(ctx, cx, cy, press > 0.2);
}

function perusal(ctx, tt) {
  const t = tt % LOOP;
  ctx.fillStyle = PC.bg; ctx.fillRect(0, 0, W, H);
  const A_END = 10.5, bIn = seg(t, A_END, A_END + .35), bOut = seg(t, 14.2, 14.8);
  if (t < A_END + .35) { ctx.globalAlpha = 1 - bIn; appScene(ctx, Math.min(t, A_END)); }
  if (t >= 14.2) { ctx.globalAlpha = bOut; appScene(ctx, 0); }
  if (t >= A_END && t < 14.8) { ctx.globalAlpha = bIn * (1 - bOut); prScene(ctx, t - A_END); }
  ctx.globalAlpha = 1;
}


/* 2: dashboard (dark) */
const lineA = new Path2D('M0 290 C80 260 160 250 250 240 S400 200 480 215 S660 150 800 120');
const lineB = new Path2D('M0 250 C90 220 140 270 230 210 S380 120 470 170 S650 90 800 60');
function dashboard(ctx, t) {
  ctx.fillStyle = '#0d1530'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#131c3b'; ctx.fillRect(0, 0, W, 84);
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(46 + i * 32, 42, 10, 0, 7); ctx.fillStyle = '#3a506b'; ctx.fill(); }
  const cw = (W - 72 - 56) / 3, widths = [.7, .46, .84];
  for (let i = 0; i < 3; i++) {
    const x = 36 + i * (cw + 28);
    rr(ctx, x, 124, cw, 150, 20, '#16214a');
    rr(ctx, x + 28, 152, (cw - 56) * .44, 18, 9, '#3a506b');
    const grow = .35 + .65 * ease(alt(t, 5));
    rr(ctx, x + 28, 210, (cw - 56) * widths[i] * grow, 34, 12, '#5bc0be');
  }
  rr(ctx, 36, 320, 800, 360, 20, '#16214a');
  ctx.save(); ctx.translate(60, 344); ctx.scale(.94, .96);
  ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.setLineDash([1100, 1100]);
  ctx.strokeStyle = '#3a506b'; ctx.lineDashOffset = 1100 * (1 - ease(alt(t - .4, 5))); ctx.stroke(lineB);
  ctx.strokeStyle = '#5bc0be'; ctx.lineDashOffset = 1100 * (1 - ease(alt(t, 5))); ctx.stroke(lineA);
  ctx.restore();
  rr(ctx, 876, 320, 368, 360, 20, '#16214a');
  const hs = [.46, .72, .38, .88, .60, .76], bw = (368 - 48 - 5 * 14) / 6;
  hs.forEach((h, i) => {
    const grow = .25 + .75 * ease(alt(t - i * .15, 5)), bh = h * (360 - 48) * grow;
    rr(ctx, 900 + i * (bw + 14), 680 - 24 - bh, bw, bh, 8, i === 3 ? '#5bc0be' : '#3a506b');
  });
}

/* 3: terminal (dark) */
const LINES = [
  { s: '$ project build --release', d: 0, c: '#cdd6e4' },
  { s: '  resolving dependencies...', d: 1.1, c: '#7f91a8' },
  { s: '  compiling 128 modules', d: 2, c: '#7f91a8' },
  { bar: true, d: 2.6 },
  { s: '  finished in 2.41s', d: 4.6, c: '#5bc0be' },
  { s: '$ project test', d: 5.4, c: '#cdd6e4' },
  { s: '  42 passed, 0 failed', d: 6.2, c: '#5bc0be' }
];
function terminal(ctx, t) {
  ctx.fillStyle = '#0a0f1f'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#121a33'; ctx.fillRect(0, 0, W, 72);
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(41 + i * 32, 36, 9, 0, 7); ctx.fillStyle = '#3a506b'; ctx.fill(); }
  ctx.font = '400 40px "JetBrains Mono", ui-monospace, monospace'; ctx.textBaseline = 'top';
  let y = 116, last = 0;
  for (const L of LINES) {
    const f = (((t - L.d) % 9) + 9) % 9 / 9;
    if (L.bar) {
      rr(ctx, 48, y + 8, 640, 22, 11, '#1c2541');
      const p = f < .22 ? f / .22 : f < .9 ? 1 : 1 - (f - .9) / .08;
      if (p > 0) rr(ctx, 48, y + 8, 640 * clamp(p), 22, 11, '#5bc0be');
      y += 74; continue;
    }
    const n = L.s.length, k = f < .04 ? f / .04 : f < .9 ? 1 : 1 - (f - .9) / .08;
    const chars = Math.floor(n * clamp(k));
    ctx.fillStyle = L.c; ctx.fillText(L.s.slice(0, chars), 48, y);
    if (chars > 0) last = ctx.measureText(L.s.slice(0, chars)).width;
    y += 74;
  }
  if (Math.floor(t * 1) % 2 === 0) { ctx.fillStyle = '#cdd6e4'; ctx.fillRect(48, y, 22, 40); }
}

/* How long each drawing's story is, in the t it receives. The page scrubs t from 0 to duration as the
   reader scrolls through the project, so scrolling forward plays it and scrolling back rewinds it. */
perusal.duration = 14.2;     // up to the click on "Open in Perusal"
dashboard.duration = 10;
terminal.duration = 8.6;

export const MOCKS = [perusal, dashboard, terminal];
