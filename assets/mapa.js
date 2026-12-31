// Mapa de conhecimento: capítulos por etapa, com o que cada um pede antes.
import { PRE } from './ordem.js';
const STAGES = ['Fundação', 'Núcleo', 'Aplicado', 'Avançado', 'Especialização', 'Fronteira'];
export function mapHTML(X, p) {
  return `<div class="map" data-map><svg class="map-e" aria-hidden="true"></svg>${STAGES.map(sg => {
    const cs = X.rows(p, sg).map(t => t.code); if (!cs.length) return '';
    return `<section class="map-c"><h2>${sg}</h2><div>${cs.map(c => { const ch = X.CH[c], st = X.stats(ch.lessons.map(l => l.id)), w = ch.weights[p.col];
      return `<a class="node w${w} ${st.p === 100 ? 'full' : ''}" href="#/ch/${c}" data-code="${c}" style="--p:${st.p}%"><span class="node-t">${X.esc(X.shortTitle(ch))}</span><small>${w === 'E' ? 'essencial' : w === 'R' ? 'recomendado' : 'opcional'}${st.done ? `, ${st.done}/${st.total}` : ''}</small></a>`; }).join('')}</div></section>`; }).join('')}</div>`;
}
export function mountMap(root) {
  const map = root.querySelector('[data-map]'); if (!map) return;
  const svg = map.querySelector('svg'), el = c => map.querySelector(`[data-code="${c}"]`);
  const lay = () => {
    if (getComputedStyle(svg).display === 'none') return; // em coluna as linhas só atrapalham
    const b = map.getBoundingClientRect(), out = [];
    svg.setAttribute('viewBox', `0 0 ${b.width} ${b.height}`);
    for (const [c, ps] of Object.entries(PRE)) for (const q of ps) {
      const a = el(q), z = el(c); if (!a || !z) continue; const r = a.getBoundingClientRect(), s = z.getBoundingClientRect(); let d;
      if (s.left >= r.right) { const x1 = r.right - b.left, y1 = r.top + r.height / 2 - b.top, x2 = s.left - b.left, y2 = s.top + s.height / 2 - b.top, m = Math.max(18, (x2 - x1) / 2); d = `M${x1} ${y1}C${x1 + m} ${y1} ${x2 - m} ${y2} ${x2} ${y2}`; }
      else { const x1 = r.left - b.left, y1 = r.top + r.height / 2 - b.top, y2 = s.top + s.height / 2 - b.top; d = `M${x1} ${y1}C${x1 - 16} ${y1} ${x1 - 16} ${y2} ${x1} ${y2}`; }
      out.push(`<path pathLength="1" data-a="${q}" data-b="${c}" d="${d}"/>`);
    }
    svg.innerHTML = out.join('');
  };
  const up = (c, s = new Set()) => { for (const q of PRE[c] || []) if (!s.has(q)) { s.add(q); up(q, s); } return s; };
  const hot = c => { const s = c ? up(c) : null; if (s) s.add(c); map.classList.toggle('hot', !!c); map.querySelectorAll('.node').forEach(n => n.classList.toggle('on', !!s && s.has(n.dataset.code))); svg.querySelectorAll('path').forEach(p => p.classList.toggle('on', !!s && s.has(p.dataset.a) && s.has(p.dataset.b))); };
  const over = e => { const n = e.target.closest('.node'); hot(n && n.dataset.code); };
  map.addEventListener('pointerover', over); map.addEventListener('pointerleave', () => hot(null)); map.addEventListener('focusin', over); map.addEventListener('focusout', () => hot(null));
  const ro = new ResizeObserver(lay); ro.observe(map); lay();
  return () => ro.disconnect();
}
export function pageMapa(X) {
  const p = X.profile();
  return X.band('Mapa de capítulos', `Na ordem de ${X.esc(p.name)}. No computador, passe o ponteiro sobre um capítulo para ver o que ajuda a estudar antes. A barra no pé de cada um é o que você já concluiu.`) + X.page(X.trackNav('mapa') + mapHTML(X, p));
}
