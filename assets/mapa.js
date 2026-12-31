// Mapa de conhecimento: capítulos por etapa, com o que cada um pede antes.
import { calm } from './charts.js';
import { PRE } from './ordem.js';
const STAGES = ['Fundação', 'Núcleo', 'Aplicado', 'Avançado', 'Especialização', 'Fronteira'];
export function mapHTML(X, p) {
  return `<div class="map" data-map><svg class="map-e" aria-hidden="true"></svg>${STAGES.map(sg => {
    const cs = X.rows(p, sg).map(t => t.code); if (!cs.length) return '';
    return `<section class="map-c"><h3>${sg}</h3><div>${cs.map(c => { const ch = X.CH[c], st = X.stats(ch.lessons.map(l => l.id)), w = ch.weights[p.col];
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
  const ro = new ResizeObserver(lay); ro.observe(map); lay(); if (!calm()) { svg.classList.add('trace'); }
  return () => ro.disconnect();
}
// Troca de perfil: cada capítulo desliza da posição antiga para a nova
export function swapMap(root, html, mount) {
  const old = new Map([...root.querySelectorAll('.node')].map(n => [n.dataset.code, n.getBoundingClientRect()])); root.innerHTML = html;
  if (!calm()) root.querySelectorAll('.node').forEach(n => { const a = old.get(n.dataset.code), b = n.getBoundingClientRect(); if (a) n.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
  return mount(root);
}
export function pageMapa(X) {
  const p = X.profile();
  return `${X.crumbs(X.A('#/hoje', 'Hoje'), 'Mapa')}<h1>Mapa do conhecimento</h1><p class="muted lead">Os capítulos na ordem de ${X.esc(p.name)}. No computador, passe o ponteiro sobre um deles para acender o que ajuda a estudar antes. O preenchimento dourado é o que você já concluiu.</p>
    <div class="row" style="margin:0 0 14px"><a class="btn small" href="#/trilha">Ver como lista</a><a class="btn small" href="#/perfil">Mudar de perfil</a></div>${mapHTML(X, p)}`;
}
