/* Project list rows: turn data-stack="rust gpui" into icon-and-name tags. */
import { tagHTML } from './tech.js';

const base = new URL('../', import.meta.url).href;   // site root, so icons resolve from /projects/ too
document.querySelectorAll('.rows .meta[data-stack]').forEach(el => {
  const tags = el.dataset.stack.split(/\s+/).filter(Boolean).map(k => tagHTML(k, base)).join('');
  el.innerHTML = `<span class="stack">${tags}</span><span class="mono year">${el.dataset.year || ''}</span>`;
});
