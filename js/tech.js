/* The tech registry, shared by the showcase and the project lists. */
/* ---------- tech registry ----------
   icon: path to an svg in assets/logos/. Without one, a monogram is drawn (letter).
   To add a tech: add an entry here, then use its key in data-stack / data-t. */
export const TECH = {
  perusal:    { name: 'Perusal',    color: '#7fa8ff', icon: 'assets/logos/perusal.svg' },
  claudecode: { name: 'Claude Code', color: '#e5947a', icon: 'assets/logos/claude.svg' },
  python:     { name: 'Python',     color: '#ffd43b', icon: 'assets/logos/python.svg' },
  cpp:        { name: 'C++',        color: '#7fb2e5', icon: 'assets/logos/cpp.svg' },
  rust:       { name: 'Rust',       color: '#f0a36b', icon: 'assets/logos/rust.svg', invert: true },   // black logo on a dark page
  gpui:       { name: 'GPUI',       color: '#8fd9c0', icon: 'assets/logos/gpui.svg', invert: true },
  tauri:      { name: 'Tauri',      color: '#ffc131', icon: 'assets/logos/tauri-mark.svg' },   // the mark only; tauri.svg is the full lockup
  react:      { name: 'React',      color: '#61dafb', icon: 'assets/logos/react.svg' },
  ffmpeg:     { name: 'FFmpeg',     color: '#7bc96f', icon: 'assets/logos/ffmpeg.svg' },
  typescript: { name: 'TypeScript', color: '#6fa8ff', icon: 'assets/logos/typescript.svg' },
  opencode:   { name: 'opencode',  color: '#e8ecf4', icon: 'assets/logos/opencode.svg' },
  bun:        { name: 'Bun',        color: '#fbf0df', icon: 'assets/logos/bun.svg' },
  github:     { name: 'GitHub',     color: '#d5dde8', icon: 'assets/logos/github.svg', invert: true },   // near-black logo on a dark page
  gitlab:     { name: 'GitLab',     color: '#fc8d4d', icon: 'assets/logos/gitlab.svg' },
  gitea:      { name: 'Gitea',      color: '#8bd16a', icon: 'assets/logos/gitea.svg' },
  forgejo:    { name: 'Forgejo',    color: '#f5a25d', icon: 'assets/logos/forgejo.svg' },
  codeberg:   { name: 'Codeberg',   color: '#5aa7e8', icon: 'assets/logos/codeberg.svg' },
  windows:    { name: 'Windows',    color: '#5cc8ff', icon: 'assets/logos/windows.svg' },
  macos:      { name: 'macOS',      color: '#d5dde8', icon: 'assets/logos/macos.svg', invert: true },  // black logo on a dark page
  kotlin:     { name: 'Kotlin',     color: '#b48cff', icon: 'assets/logos/kotlin-mark.svg' },   // the mark only; kotlin.svg is the full lockup
  monkeyc:    { name: 'Monkey C',   color: '#7fd6a0', icon: 'assets/logos/monkeyc.svg' }
};
/* base: prefix for icon paths, for pages that are not at the site root */
export const tagHTML = (key, base = '') => {
  const t = TECH[key]; if (!t) return '';
  if (t.wordmark) return `<span class="tag tag-wm" role="img" aria-label="${t.name}"><img src="${base}${t.icon}" alt="" height="22"></span>`;
  const icon = t.icon ? `<img${t.invert ? ' class="invert"' : ''} src="${base}${t.icon}" alt="" width="18" height="18">` : `<span class="ico" aria-hidden="true">${t.letter}</span>`;
  return `<span class="tag" style="color:${t.color}">${icon}${t.name}</span>`;
};

