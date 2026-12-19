(() => {
  const T = window.bubbleTuner;
  const defs = [
    // key, label, min, max, step, rebuilds bubbles?
    ['cover', 'Density (cover)', 0.3, 3.5, 0.05, true],
    ['minR', 'Smallest bubble', 0.001, 0.02, 0.0005, true],
    ['spanR', 'Size range', 0.005, 0.12, 0.0025, true],
    ['skew', 'Small-bubble bias', 1, 6, 0.1, true],
    ['spacing', 'Spacing (no overlap)', 0, 1, 0.02, true],
    ['tempo', 'Time speed', 0.1, 4, 0.05, false],
    ['life', 'Lifetime (new bubbles)', 0.3, 3, 0.05, false],
    ['rise', 'Rise speed', 0, 8, 0.1, false],
    ['wobble', 'Wobble', 0, 5, 0.1, false],
    ['rim', 'Rim opacity', 0, 1, 0.02, false],
    ['highlight', 'Highlight opacity', 0, 1, 0.02, false],
    ['bright', 'Photo brightness', 0.4, 3, 0.05, false],
    ['sat', 'Photo saturation', 0, 2.5, 0.05, false]
  ];
  // easter egg: evaluating the word `xenon` in the console toggles this panel
  const panel = document.getElementById('tuner');
  Object.defineProperty(window, 'xenon', { configurable: true, get() { return panel.classList.toggle('on') ? 'tuner on' : 'tuner off'; } });
  const body = document.getElementById('tuner-body');
  const fmt = (v, step) => (+v).toFixed(step < 0.01 ? 4 : step < 0.1 ? 2 : 1);
  let timer;
  const inputs = {};
  defs.forEach(([k, label, min, max, step, rebuild]) => {
    const l = document.createElement('label');
    l.innerHTML = `<span>${label}</span><span></span><input type="range" min="${min}" max="${max}" step="${step}">`;
    const r = l.querySelector('input'), out = l.children[1];
    r.value = T.P[k]; out.textContent = fmt(T.P[k], step);
    r.addEventListener('input', () => {
      T.P[k] = +r.value; out.textContent = fmt(r.value, step);
      if (rebuild) { clearTimeout(timer); timer = setTimeout(T.reinit, 120); } else T.redraw();
    });
    inputs[k] = [r, out, step];
    body.appendChild(l);
  });
  const row = document.createElement('div'); row.className = 'row';
  row.innerHTML = '<button id="t-reset">Reset</button><button id="t-copy">Show values</button>';
  body.appendChild(row);
  const ta = document.createElement('textarea'); ta.hidden = true; ta.readOnly = true; body.appendChild(ta);
  document.getElementById('t-reset').onclick = () => {
    Object.assign(T.P, T.DEFAULTS);
    for (const k in inputs) { inputs[k][0].value = T.P[k]; inputs[k][1].textContent = fmt(T.P[k], inputs[k][2]); }
    T.reinit();
  };
  document.getElementById('t-copy').onclick = () => {
    ta.value = JSON.stringify(T.P, null, 2); ta.hidden = false; ta.select();
    navigator.clipboard?.writeText(ta.value).catch(() => {});
  };
})();
