// Gráficos em SVG, responsivos, com leitura ao passar o ponteiro. Sem dependências.
export const nf = (v, d = 2) => (Object.is(v, -0) ? 0 : v).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−');
export const pf = (v, d = 1) => nf(v * 100, d) + '%';
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function ticks(a, b, n = 5) {
  const raw = (b - a) / n, m = 10 ** Math.floor(Math.log10(raw)), e = raw / m, s = (e < 1.5 ? 1 : e < 3 ? 2 : e < 7 ? 5 : 10) * m, out = [];
  for (let v = Math.ceil(a / s - 1e-9) * s; v <= b + s * 1e-9; v += s) out.push(Math.abs(v) < s * 1e-9 ? 0 : v);
  return out;
}
/* o: { aria, h, lines:[{name,c,pts:[[x,y]],dash}], many:[[ [x,y] ]], bars:{name,c,items:[{x0,x1,y,c}],key:[[c,texto]]}, dots:[{x,y,name,c,at:[dx,dy]}],
        hrefs/vrefs:[{v,label}], x:[min,max], y:[min,max], fx, fy, xTitle, yTitle, xt } */
export function xy(el, o) {
  if (el._skip) return; // cartão de prévia: só o primeiro gráfico
  el._o = o;
  if (!el._ro) { el.classList.add('chart'); el._ro = new ResizeObserver(() => { if (el.clientWidth && el.clientWidth !== el._w) draw(el); }); el._ro.observe(el); wireHover(el); }
  draw(el);
}
function draw(el) {
  const o = el._o, W = (el._w = el.clientWidth || 600), H = el._h || o.h || Math.round(Math.max(210, Math.min(330, W * 0.5)));
  const fx = o.fx || (v => nf(v, 0)), fy = o.fy || (v => nf(v, 0));
  const lines = o.lines || [], bars = o.bars?.items || [], dots = o.dots || [], many = o.many || [], hr = o.hrefs || [], vr = o.vrefs || [];
  let [x0, x1] = o.x || [Infinity, -Infinity], [y0, y1] = o.y || [Infinity, -Infinity];
  const all = [...lines.flatMap(l => l.pts), ...dots.map(d => [d.x, d.y]), ...(o.y && o.x ? [] : many.flat())];
  if (!o.x) { for (const p of all) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; } for (const b of bars) { x0 = Math.min(x0, b.x0); x1 = Math.max(x1, b.x1); } for (const r of vr) { x0 = Math.min(x0, r.v); x1 = Math.max(x1, r.v); } }
  if (!o.y) {
    for (const p of all) if (Number.isFinite(p[1])) { if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
    for (const b of bars) y1 = Math.max(y1, b.y); if (bars.length) y0 = 0;
    for (const r of hr) { y0 = Math.min(y0, r.v); y1 = Math.max(y1, r.v); }
    const pad = (y1 - y0 || 1) * 0.07; if (!bars.length) y0 -= pad; y1 += pad;
  }
  const yt = ticks(y0, y1, H < 180 ? 3 : 5), L = Math.max(...yt.map(t => fy(t).length)) * 7 + 14, R = 14, T = (o.yTitle ? 24 : 12) + (vr.length ? 4 : 0), B = o.xTitle ? 44 : 28;
  const X = v => L + (v - x0) / (x1 - x0 || 1) * (W - L - R), Y = v => H - B - (v - y0) / (y1 - y0 || 1) * (H - T - B);
  const cl = v => Math.max(T - 40, Math.min(H + 40, v)), path = pts => pts.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)} ${cl(Y(p[1])).toFixed(1)}`).join('');
  const id = 'k' + (el._id ||= Math.random().toString(36).slice(2, 8)), xt = o.xt || ticks(x0, x1, Math.max(3, Math.floor(W / 110)));
  let s = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(o.aria || '')}"><clipPath id="${id}"><rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}"/></clipPath>`;
  s += yt.map(t => `<line class="g" x1="${L}" x2="${W - R}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${L - 8}" y="${Y(t) + 4}" text-anchor="end">${fy(t)}</text>`).join('');
  s += xt.map(t => `<text x="${X(t)}" y="${H - B + 18}" text-anchor="middle">${fx(t)}</text>`).join('');
  if (o.yTitle) s += `<text class="ti" x="0" y="11">${esc(o.yTitle)}</text>`;
  if (o.xTitle) s += `<text class="ti" x="${L + (W - L - R) / 2}" y="${H - 5}" text-anchor="middle">${esc(o.xTitle)}</text>`;
  s += `<g clip-path="url(#${id})">`;
  if (many.length) s += `<path class="many" d="${many.map(path).join('')}"/>`;
  for (const b of bars) { const a = X(b.x0) + 1, w = Math.max(1, X(b.x1) - X(b.x0) - 2), h = Y(0) - Y(b.y), r = Math.min(4, w / 2, h); if (h > 0) s += `<path class="b ${b.c || o.bars.c || 'c1'}" d="M${a} ${Y(0)}v${-(h - r)}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - r}z"/>`; }
  s += hr.map(r => `<line class="r" x1="${L}" x2="${W - R}" y1="${Y(r.v)}" y2="${Y(r.v)}"/>`).join('') + vr.map(r => `<line class="r" x1="${X(r.v)}" x2="${X(r.v)}" y1="${T}" y2="${H - B}"/>`).join('');
  s += lines.map(l => `<path class="l ${l.c}" ${l.dash ? 'stroke-dasharray="6 5"' : ''} d="${path(l.pts)}"/>`).join('') + '</g>';
  s += dots.map(d => `<circle class="d ${d.c || 'c1'}" cx="${X(d.x)}" cy="${Y(d.y)}" r="5"/>`).join('');
  const near = [];
  for (const d of dots) if (d.name && !d.quiet) { if (d.at) { s += `<text class="lb" x="${X(d.x) + d.at[0]}" y="${Y(d.y) + d.at[1]}" text-anchor="${d.at[0] < 0 ? 'end' : 'start'}">${esc(d.name)}</text>`; continue; } const right = X(d.x) > W - 110; let y = Y(d.y) - 9; while (near.some(n => Math.abs(n[0] - X(d.x)) < 90 && Math.abs(n[1] - y) < 14)) y += 15; near.push([X(d.x), y]); s += `<text class="lb" x="${X(d.x) + (right ? -8 : 8)}" y="${y}" text-anchor="${right ? 'end' : 'start'}">${esc(d.name)}</text>`; }
  s += hr.map(r => `<text class="lb" x="${W - R - 2}" y="${Y(r.v) - 6}" text-anchor="end">${esc(r.label)}</text>`).join('');
  [...vr].sort((a, b) => a.v - b.v).forEach((r, i) => { const right = X(r.v) > L + (W - L - R) * 0.6; s += `<text class="lb" x="${X(r.v) + (right ? -6 : 6)}" y="${T + 11 + i * 15}" text-anchor="${right ? 'end' : 'start'}">${esc(r.label)}</text>`; });
  s += `<g class="hov" hidden><line class="h" y1="${T}" y2="${H - B}"/></g></svg>`;
  const lg = lines.filter(l => l.name).length > 1 ? `<div class="legend">${lines.filter(l => l.name).map(l => `<span><i class="${l.c} ${l.dash ? 'dash' : ''}"></i>${esc(l.name)}</span>`).join('')}</div>` : o.bars?.key && !el._h ? `<div class="legend">${o.bars.key.map(([c, t]) => `<span><i class="${c}"></i>${esc(t)}</span>`).join('')}</div>` : '';
  el.innerHTML = `${lg}<div class="plot">${s}<div class="ctip" hidden></div></div>`;
  el._s = { X, Y, x0, x1, L, R, T, B, W, H, fx: o.tx || fx, fy: o.ty || fy };
}
function wireHover(el) {
  const hide = () => { const t = el.querySelector('.ctip'), h = el.querySelector('.hov'); if (t) t.hidden = true; if (h) h.setAttribute('hidden', ''); };
  const move = e => {
    const svg = el.querySelector('svg'), o = el._o, s = el._s; if (!svg || !s) return;
    const b = svg.getBoundingClientRect(), mx = (e.clientX - b.left) * s.W / b.width, my = (e.clientY - b.top) * s.H / b.height; if (mx < s.L - 8 || mx > s.W - s.R + 8) return hide();
    const v = s.x0 + (mx - s.L) / (s.W - s.L - s.R) * (s.x1 - s.x0); let title, rows = [], px, marks = '';
    if (o.bars) { const it = o.bars.items.find(k => v >= k.x0 && v < k.x1); if (!it) return hide(); px = s.X((it.x0 + it.x1) / 2); title = o.bars.tip ? o.bars.tip(it) : `${s.fx(it.x0)} a ${s.fx(it.x1)}`; rows = [[it.c || o.bars.c || 'c1', o.bars.name, (o.bars.fy || s.fy)(it.y)]]; }
    else if (o.points) { let best, bd = 1e9; for (const p of o.points) { const d = Math.hypot(s.X(p.x) - mx, s.Y(p.y) - my); if (d < bd) { bd = d; best = p; } } if (bd > 60) return hide(); px = s.X(best.x); title = best.name; rows = best.rows; marks = `<circle class="d ${best.c || 'c1'}" cx="${px}" cy="${s.Y(best.y)}" r="5"/>`; }
    else { const L0 = (o.lines || [])[0]; if (!L0) return hide(); let k = 0, bd = 1e9; L0.pts.forEach((p, i) => { const d = Math.abs(p[0] - v); if (d < bd) { bd = d; k = i; } }); const x = L0.pts[k][0]; px = s.X(x); title = s.fx(x); for (const l of o.lines) { const p = l.pts[k]; if (p && Number.isFinite(p[1])) { rows.push([l.c, l.name || o.yTitle || '', s.fy(p[1])]); marks += `<circle class="d ${l.c}" cx="${px}" cy="${s.Y(p[1])}" r="4.5"/>`; } } }
    const h = svg.querySelector('.hov'); h.removeAttribute('hidden'); h.innerHTML = `<line class="h" x1="${px}" x2="${px}" y1="${s.T}" y2="${s.H - s.B}"/>${marks}`;
    const t = el.querySelector('.ctip'); t.innerHTML = `<b>${esc(title)}</b>${rows.map(r => `<span><i class="${r[0]}"></i><strong>${esc(r[2])}</strong> ${esc(r[1])}</span>`).join('')}`; t.hidden = false;
    const w = t.offsetWidth, cx = px * b.width / s.W; t.style.left = Math.max(0, Math.min(b.width - w, cx + 12 + w > b.width ? cx - w - 12 : cx + 12)) + 'px'; t.style.top = Math.max(0, Math.min(b.height - t.offsetHeight - 30, (e.clientY - b.top) - t.offsetHeight / 2)) + 'px';
  };
  el.addEventListener('pointermove', move); el.addEventListener('pointerdown', move); el.addEventListener('pointerleave', hide);
}
export function hist(xs, n, lo = Math.min(...xs), hi = Math.max(...xs)) {
  const w = (hi - lo) / n || 1, c = new Array(n).fill(0); for (const x of xs) if (x >= lo && x <= hi) c[Math.min(n - 1, Math.floor((x - lo) / w))]++;
  return c.map((y, i) => ({ x0: lo + i * w, x1: lo + (i + 1) * w, y }));
}
