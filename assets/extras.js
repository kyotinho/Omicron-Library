// Peças que ficavam na página inicial e agora moram dentro das ferramentas: o palpite do Sharpe e o leque de cenários.
import { rng, normals, probBelow, inv, noiseSharpes, expMaxSharpe } from './quant.js';
import { nf, pf, calm } from './charts.js';

const LO = -3.4, HI = 3.4, COLS = 34;
// 100 Sharpes de puro acaso empilhados em colunas: [coluna, altura, é o melhor?]
function stack(seed) { const s = noiseSharpes({ n: 100, seed }), best = Math.max(...s), lv = {}; return { best, pts: s.map(v => { const k = Math.round((v - LO) / (HI - LO) * COLS), h = (lv[k] = (lv[k] || 0) + 1); return [k, h, v === best]; }).map((p, _, a) => { // a melhor fica no topo da sua coluna
  const b = a.find(q => q[2]), top = lv[b[0]]; return p === b ? [p[0], top, true] : p[0] === b[0] && p[1] === top ? [p[0], b[1], false] : p; }) }; }

/* Figura parada, usada na lição "O melhor de mil tentativas" e na prévia da página inicial */
export function dotsFigure(seed = 3) {
  const { best, pts } = stack(seed), X = k => 10 + k * 9.7;
  return `<svg viewBox="0 0 350 172" role="img" aria-label="Sharpe de 100 estratégias simuladas sem habilidade. A melhor chegou a ${nf(best, 1)}."><line class="ax" x1="4" x2="346" y1="146" y2="146"/>${pts.sort((a, b) => a[2] - b[2]).map(([k, h, b]) => `<circle cx="${X(k).toFixed(1)}" cy="${146 - h * 10.4}" r="${b ? 5.4 : 4.3}" class="${b ? 'best' : 'pt'}"/>`).join('')}${[-3, -2, -1, 0, 1, 2, 3].map(t => `<text x="${X((t - LO) / (HI - LO) * COLS).toFixed(1)}" y="164" text-anchor="middle">${nf(t, 0)}</text>`).join('')}</svg>`;
}

/* ---------------- palpite: o melhor Sharpe entre 100 ---------------- */
export const quizHTML = () => `<section class="quiz" data-quiz><div><h2>Antes de mexer, um palpite</h2><p>Você testou 100 estratégias por um ano. Nenhuma tem habilidade: todas são puro acaso. Qual Sharpe você espera ver na melhor delas?</p>
  <div class="quiz-o" role="group" aria-label="Respostas">${[['0', 'Perto de 0'], ['1', 'Perto de 1'], ['2.5', 'Perto de 2,5'], ['5', 'Perto de 5']].map(([v, t]) => `<button type="button" data-try="${v}">${t}</button>`).join('')}</div><div class="quiz-a" data-ans role="status"></div></div>
  <div class="quiz-v" data-dots aria-hidden="true"></div></section>`;
export function mountQuiz(root) {
  const el = root.querySelector('[data-quiz]'); if (!el) return;
  const $ = s => el.querySelector(s), box = $('[data-dots]');
  const dots = seed => { const { best, pts } = stack(seed); box.innerHTML = pts.map(([k, h, b]) => `<i class="${b ? 'best' : ''}" style="--x:${(k / COLS * 100).toFixed(1)}%;--y:${h};--d:${Math.round((k + h) * 14)}ms"></i>`).join('') + `<span class="ax">${[-3, -2, -1, 0, 1, 2, 3].map(t => `<u style="--x:${((t - LO) / (HI - LO) * 100).toFixed(1)}%">${nf(t, 0)}</u>`).join('')}</span>`; return best; };
  let best = dots(3);
  el.querySelectorAll('[data-try]').forEach(b => (b.onclick = () => {
    const ok = b.dataset.try === '2.5'; box.classList.add('go');
    el.querySelectorAll('[data-try]').forEach(x => { const c = x.dataset.try === '2.5' ? 'ok' : x === b ? 'no' : ''; x.className = c; x.innerHTML = x.textContent.replace(/ \((certa|sua escolha)\)$/, '') + (c === 'ok' ? ' <small>(certa)</small>' : c ? ' <small>(sua escolha)</small>' : ''); });
    $('[data-ans]').innerHTML = `<p><b>${ok ? 'Isso.' : 'É mais do que parece.'}</b> O valor esperado é ${nf(expMaxSharpe(100), 1)}. Neste sorteio a melhor chegou a <span data-b>${nf(best, 1)}</span>, sem nenhuma habilidade. Ela é o ponto vermelho.</p><p class="row"><button type="button" data-re>Sortear outras 100</button><a class="lk" href="#/item/${encodeURIComponent('om:O3:3')}">Abrir a lição</a></p>`;
    $('[data-re]').onclick = () => { best = dots(1 + Math.floor(Math.random() * 1e6)); $('[data-b]').textContent = nf(best, 1); };
  }));
}

/* ---------------- leque de cenários: os mesmos sorteios são redesenhados quando você muda os números ---------------- */
export const fanHTML = () => `<section class="fan" data-fan><h2>Veja os cenários um por um</h2><p class="fan-say"><span data-say></span></p>
  <div class="fan-s"><label class="ctl"><span>Volatilidade<output data-o="sigma"></output></span><input type="range" data-h="sigma" min="5" max="60" step="1" value="25"></label>
  <label class="ctl"><span>Retorno esperado<output data-o="mu"></output></span><input type="range" data-h="mu" min="-10" max="30" step="1" value="8"></label><button type="button" data-again>Sortear de novo</button></div>
  <p class="legend"><span><i class="c2"></i>terminou com ganho (+)</span><span><i class="c3"></i>terminou com perda (−)</span><span><i class="c1"></i>cenário sob o ponteiro</span></p><div class="plotbox"><canvas aria-hidden="true"></canvas></div></section>`;
export function mountFan(host) {
  const root = host.querySelector('[data-fan]'); if (!root) return;
  const cv = root.querySelector('canvas'), g = cv.getContext('2d'), N = 170, M = 90, st = { sigma: 25, mu: 8 }; let W = 0, H = 0, Z, prog = 1, raf = 0, hover = -1, lo, hi;
  const roll = seed => { const z = normals(rng(seed)), d = Math.sqrt(1 / M); Z = Array.from({ length: N }, () => { const a = new Float32Array(M + 1); for (let t = 1; t <= M; t++) a[t] = a[t - 1] + d * z(); return a; }); };
  const col = n => getComputedStyle(root).getPropertyValue(n).trim();
  const geo = () => ({ x0: 6, x1: W - (W > 700 ? 130 : 66), top: 8, bot: H - 8 });
  const yOf = (l, q) => q.bot - (l - lo) / (hi - lo) * (q.bot - q.top), val = (i, t) => { const s = st.sigma / 100; return (st.mu / 100 - s * s / 2) * t / M + s * Z[i][t]; };
  const draw = () => {
    if (!W) return;
    const q = geo(), k = Math.max(1, Math.round(M * Math.min(1, prog / .8))), hp = Math.max(0, (prog - .7) / .3), X = t => q.x0 + (q.x1 - q.x0) * t / M, C = { red: col('--c1'), win: col('--c2'), loss: col('--c3'), bg: col('--plot'), ref: col('--edge') }; g.clearRect(0, 0, W, H); g.lineWidth = 1; g.lineJoin = 'round';
    for (const up of [0, 1]) { g.beginPath(); for (let i = 0; i < N; i++) { if ((val(i, M) >= 0) !== !!up || i === hover) continue; g.moveTo(X(0), yOf(0, q)); for (let t = 1; t <= k; t++) g.lineTo(X(t), yOf(val(i, t), q)); } g.globalAlpha = up ? .34 : .2; g.strokeStyle = up ? C.win : C.loss; g.stroke(); g.globalAlpha = 1; }
    g.setLineDash([3, 5]); g.strokeStyle = C.ref; g.beginPath(); g.moveTo(X(0), yOf(0, q)); g.lineTo(q.x1, yOf(0, q)); g.stroke(); g.setLineDash([]);
    if (hp > 0) { const B = 30, c = new Array(B).fill(0), h = (q.bot - q.top) / B; for (let i = 0; i < N; i++) c[Math.max(0, Math.min(B - 1, Math.floor((val(i, M) - lo) / (hi - lo) * B)))]++; const mx = Math.max(...c, 12), w = W - q.x1 - 12; c.forEach((v, b) => { if (!v) return; g.fillStyle = lo + (b + .5) / B * (hi - lo) >= 0 ? C.win : C.loss; g.fillRect(q.x1 + 8, q.bot - (b + 1) * h + 1, v / mx * w * hp, h - 2); }); }
    if (hover >= 0) { g.beginPath(); g.moveTo(X(0), yOf(0, q)); for (let t = 1; t <= M; t++) g.lineTo(X(t), yOf(val(hover, t), q)); g.strokeStyle = C.red; g.lineWidth = 2.5; g.stroke(); const e = val(hover, M), y = Math.max(28, yOf(e, q)), s = `${e >= 0 ? '+' : '−'}${nf(Math.abs((Math.exp(e) - 1) * 100), 0)}%`; g.font = '600 15px Rubik, sans-serif'; const tw = g.measureText(s).width; g.fillStyle = C.loss; g.fillRect(q.x1 - tw - 14, y - 27, tw + 12, 22); g.fillStyle = C.bg; g.fillText(s, q.x1 - tw - 8, y - 11); }
  };
  const say = () => { const m = st.mu / 100, s = st.sigma / 100, p5 = Math.exp(m - s * s / 2 + s * inv(.05)) - 1; root.querySelector('[data-o="sigma"]').textContent = st.sigma + '%'; root.querySelector('[data-o="mu"]').textContent = nf(st.mu, 0) + '%'; root.querySelector('[data-say]').innerHTML = `Um ano de um investimento, simulado ${N} vezes. Com estes números, a chance de terminar com perda é de <b>${pf(probBelow({ mu: m, sigma: s, T: 1 }), 0)}</b>, e nos piores 5% dos casos ${p5 < 0 ? `você perde <b>${pf(-p5, 0)}</b> ou mais` : `você ainda ganha até <b>${pf(p5, 0)}</b>`}.`; };
  const play = () => { cancelAnimationFrame(raf); if (calm()) { prog = 1; return draw(); } const t0 = performance.now(), f = t => { prog = Math.min(1, (t - t0) / 1600); prog = 1 - (1 - prog) ** 2; draw(); if (t - t0 < 1600) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); };
  const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; [lo, hi] = [Math.log(.44), Math.log(2.4)]; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); draw(); };
  roll(8);
  root.addEventListener('input', e => { const k = e.target.dataset.h; if (!k) return; st[k] = +e.target.value; e.target.style.setProperty('--v', (st[k] - e.target.min) / (e.target.max - e.target.min) * 100 + '%'); cancelAnimationFrame(raf); prog = 1; draw(); say(); });
  root.querySelectorAll('input').forEach(i => i.style.setProperty('--v', (i.value - i.min) / (i.max - i.min) * 100 + '%'));
  root.querySelector('[data-again]').onclick = () => { hover = -1; roll(1 + Math.floor(Math.random() * 1e6)); play(); };
  cv.addEventListener('pointermove', e => { if (prog < 1) return; const r = cv.getBoundingClientRect(), q = geo(), t = Math.round((e.clientX - r.left - q.x0) / (q.x1 - q.x0) * M); let b = -1, bd = 26; if (t > 2) for (let i = 0; i < N; i++) { const d = Math.abs(yOf(val(i, Math.min(M, t)), q) - (e.clientY - r.top)); if (d < bd) { bd = d; b = i; } } if (b !== hover) { hover = b; draw(); } });
  cv.addEventListener('pointerleave', () => { if (hover >= 0) { hover = -1; draw(); } });
  const ro = new ResizeObserver(size), mo = new MutationObserver(draw); ro.observe(cv); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); size(); say(); draw();
  return () => { cancelAnimationFrame(raf); ro.disconnect(); mo.disconnect(); };
}
