// Treino para entrevista: contas de cabeça, prova de 80 em 8 minutos e questões com explicação.
import { nf } from './charts.js';
const $ = (s, el = document) => el.querySelector(s);
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export function parseNum(s) {
  let t = String(s).trim().toLowerCase().replace(/r\$|\s|º|°/g, '').replace(/−/g, '-'); if (!t) return null;
  const pct = t.endsWith('%'); if (pct) t = t.slice(0, -1);
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '');
  t = t.replace(',', '.'); const m = t.match(/^(-?\d*\.?\d+)\/(\d*\.?\d+)$/), v = m ? +m[1] / +m[2] : /^-?\d*\.?\d+$/.test(t) ? +t : NaN;
  return Number.isFinite(v) ? { v, pct } : null;
}
// Aceita arredondamento de até 1,5%. "33%" vale para uma resposta em fração, como 1/3
export function right(ans, r) { const near = x => Math.abs(x - r) <= Math.max(Math.abs(r) * 0.015, 0.005); return !!ans && (near(ans.v) || (ans.pct && Math.abs(r) <= 1 && near(ans.v / 100))); }
export function conta() {
  const k = ri(0, 3); if (k === 0) { const a = ri(12, 99), b = ri(12, 99); return [`${a} + ${b}`, a + b]; }
  if (k === 1) { const a = ri(12, 99), b = ri(12, 99); return [`${a + b} − ${a}`, b]; }
  const a = ri(3, 12), b = ri(3, 60); return k === 2 ? [`${a} × ${b}`, a * b] : [`${a * b} ÷ ${a}`, b];
}
export function prova() { // conta com quatro alternativas plausíveis
  const f1 = v => nf(v, Number.isInteger(+v.toFixed(6)) ? 0 : +v.toFixed(1) === +v.toFixed(6) ? 1 : +v.toFixed(2) === +v.toFixed(6) ? 2 : 3);
  let q, r, d; const k = ri(0, 6);
  if (k === 0) { const a = ri(120, 990), b = ri(120, 990); q = `${a} + ${b}`; r = a + b; d = [10, -10, 100, -1, 1]; }
  else if (k === 1) { const a = ri(200, 990), b = ri(20, 190); q = `${a} − ${b}`; r = a - b; d = [10, -10, 100, -1, 1]; }
  else if (k === 2) { const a = ri(12, 39), b = ri(6, 25); q = `${a} × ${b}`; r = a * b; d = [a, -a, b, -b, 10]; }
  else if (k === 3) { const p = [5, 10, 15, 20, 25, 30, 40, 60, 75][ri(0, 8)], n = ri(2, 40) * 20; q = `${p}% de ${n}`; r = p * n / 100; d = [n / 20, -n / 20, n / 10, r, n / 40]; }
  else if (k === 4) { const a = ri(11, 99) / 10, b = ri(3, 12); q = `${f1(a)} × ${b}`; r = a * b; d = [b / 10, -b / 10, 1, -1, b]; }
  else if (k === 5) { const b = [2, 4, 5, 8, 20, 25][ri(0, 5)], a = ri(1, b * 2 - 1); q = `${a} ÷ ${b}`; r = a / b; d = [1 / b, -1 / b, .1, .05, -.1]; }
  else { const a = ri(12, 35); q = `${a}²`; r = a * a; d = [a, -a, 10, -10, 2 * a]; }
  const set = new Set([f1(r)]); for (const x of d.sort(() => Math.random() - .5)) if (set.size < 4 && r + x > 0) set.add(f1(r + x)); let e = 2; while (set.size < 4) set.add(f1(r + e++));
  return { q, r: f1(r), op: [...set].sort(() => Math.random() - .5) };
}
const T0 = S => (S.treino = Object.assign({ contas: [], prova: [], q: {} }, S.treino || {}));
const mmss = s => `${Math.floor(s / 60)}:${String(Math.max(0, s % 60)).padStart(2, '0')}`;

export function pageTreino(sub, X, q) {
  const t = T0(X.S), cr = (...x) => X.crumbs(X.A('#/hoje', 'Hoje'), ...x), it = X.TR.itens, best = a => (a.length ? Math.max(...a.map(z => z.s)) : null);
  if (sub === 'contas') return `${cr(X.A('#/treino', 'Treino'), 'Contas de cabeça')}<h1>Contas de cabeça</h1><p class="muted lead">Dois minutos, quantas você conseguir. A próxima aparece assim que você acerta.</p><div class="game card" data-game="contas"></div>`;
  if (sub === 'prova') return `${cr(X.A('#/treino', 'Treino'), '80 em 8')}<h1>80 em 8</h1><p class="muted lead">Oitenta contas em oito minutos, no formato comum em testes de trading. Acerto vale 1, erro tira 1 e pular não muda nada.</p><div class="game card" data-game="prova"></div>`;
  if (sub === 'questoes') return `${cr(X.A('#/treino', 'Treino'), 'Questões')}<h1>Questões de entrevista</h1><div class="game" data-game="questoes" data-q="${X.esc(q.q || '')}" data-tema="${X.esc(q.tema || '')}"></div>`;
  const ok = it.filter(x => t.q[x.id]?.ok).length, bc = best(t.contas), bp = best(t.prova);
  return `${cr('Treino')}<h1>Treino</h1><p class="muted lead">O que as entrevistas cobram e a leitura não treina: rapidez, probabilidade e explicar o raciocínio.</p>
    <div class="modes">
      <a class="mode" href="#/treino/contas"><span class="mode-eq" aria-hidden="true">37 × 8</span><strong>Contas de cabeça</strong><span>Dois minutos contra o relógio.</span><small>${bc === null ? 'Você ainda não jogou.' : `Seu recorde é ${bc}, em ${t.contas.length} ${t.contas.length > 1 ? 'sessões' : 'sessão'}.`}</small></a>
      <a class="mode" href="#/treino/prova"><span class="mode-eq" aria-hidden="true">8:00</span><strong>80 em 8</strong><span>Prova de múltipla escolha com desconto por erro.</span><small>${bp === null ? 'Você ainda não fez.' : `Sua melhor nota é ${bp}.`}</small></a>
      <a class="mode" href="#/treino/questoes"><span class="mode-eq" aria-hidden="true">P(A | B)</span><strong>Questões de entrevista</strong><span>${it.length} questões com explicação.</span><small>${ok} de ${it.length} resolvidas.</small></a>
    </div>
    ${t.contas.length > 1 ? `<h2>Suas sessões de contas</h2><div class="card" data-hist></div>` : ''}
    <h2>Por tema</h2><div class="card">${Object.entries(X.TR.temas).map(([k, n]) => { const xs = it.filter(x => x.tema === k), d = xs.filter(x => t.q[x.id]?.ok).length; return `<div class="arearow"><a href="#/treino/questoes?tema=${k}">${n}</a>${X.bar(X.pct(d, xs.length))}<span class="muted tiny">${d}/${xs.length}</span></div>`; }).join('')}</div>
    <p class="muted" style="margin-top:18px">Para mais volume, veja os ${X.A('#/area/rec/practice', 'sites de treino')} nos recursos. O que cada etapa mede está na lição ${X.A('#/item/' + encodeURIComponent('om:O4:4'), 'O processo seletivo')}.</p>`;
}
// Questão do dia: a mesma o dia todo, sem repetir até a lista acabar
export function questaoDoDia(itens, dia) { const d = Math.floor(Date.parse(dia + 'T12:00:00Z') / 864e5); return itens[(d * 7) % itens.length]; }

export function mountTreino(root, X, xy) {
  const h = $('[data-hist]', root); if (h) { const c = X.S.treino.contas.slice(-30); xy(h, { h: 190, aria: 'Pontuação por sessão', yTitle: 'Acertos em dois minutos', xTitle: 'Sessão', xt: c.map((_, i) => i + 1).filter(i => c.length < 9 || i % 5 === 0), tx: (x) => `Sessão ${x}, ${X.br(c[x - 1].d)}`, y: [0, Math.max(...c.map(z => z.s)) * 1.15], lines: [{ name: 'acertos', c: 'c1', pts: c.map((z, i) => [i + 1, z.s]) }] }); }
  const g = $('[data-game]', root); if (!g) return;
  return { contas, prova: jogoProva, questoes }[g.dataset.game](g, X);
}
function contas(g, X) {
  let iv, end, s = 0, cur, log = [], t0;
  const start = () => {
    s = 0; log = []; end = Date.now() + 120000;
    g.innerHTML = `<div class="g-top"><span class="g-clock" data-c>2:00</span><span><b data-s>0</b> certas</span></div><label class="g-q" for="ans" data-q></label><input id="ans" class="g-in" inputmode="decimal" autocomplete="off" aria-label="Resposta"><div class="g-foot"><button type="button" class="ghost" data-stop>Encerrar</button></div>`;
    $('[data-stop]', g).onclick = fim; const i = $('#ans', g);
    i.oninput = () => { if (parseNum(i.value)?.v === cur[1]) { s++; log.push([cur[0], (Date.now() - t0) / 1000]); $('[data-s]', g).textContent = s; next(); } };
    next(); i.focus(); clearInterval(iv); iv = setInterval(tick, 200);
  };
  const next = () => { cur = conta(); t0 = Date.now(); $('[data-q]', g).textContent = cur[0]; const i = $('#ans', g); i.value = ''; g.classList.remove('hit'); void g.offsetWidth; if (s) g.classList.add('hit'); };
  const tick = () => { const r = Math.ceil((end - Date.now()) / 1000); $('[data-c]', g).textContent = mmss(Math.max(0, r)); if (r <= 0) fim(); };
  const fim = () => {
    clearInterval(iv); const t = T0(X.S), old = t.contas.length ? Math.max(...t.contas.map(z => z.s)) : null; if (s) { t.contas.push({ d: X.today(), s }); t.contas = t.contas.slice(-200); X.bump(); X.save(); }
    const slow = [...log].sort((a, b) => b[1] - a[1]).slice(0, 3);
    g.innerHTML = `<div class="g-end"><b class="g-big">${s}</b><p>${s === 1 ? 'conta certa' : 'contas certas'}${old !== null && s > old ? '. Novo recorde!' : old !== null ? `. Seu recorde é ${old}.` : '.'}</p>${slow.length ? `<p class="muted">Mais demoradas: ${slow.map(z => `${z[0]} (${nf(z[1], 1)} s)`).join(', ')}.</p>` : ''}<div class="row"><button class="primary" data-go>Jogar de novo</button><a class="btn" href="#/treino">Voltar ao Treino</a></div></div>`; $('[data-go]', g).onclick = start;
  };
  g.innerHTML = '<div class="g-end"><p>As quatro operações com números inteiros. Use o teclado e não aperte Enter: a resposta certa já avança.</p><button class="primary lg" data-go>Começar</button></div>'; $('[data-go]', g).onclick = start;
  return () => clearInterval(iv);
}
function jogoProva(g, X) {
  let iv, end, qs, k, a;
  const start = () => { qs = Array.from({ length: 80 }, prova); a = []; k = 0; end = Date.now() + 480000; show(); clearInterval(iv); iv = setInterval(tick, 250); };
  const show = () => { const q = qs[k]; g.innerHTML = `<div class="g-top"><span class="g-clock" data-c></span><span>Conta <b>${k + 1}</b> de 80</span></div><div class="g-q">${q.q}</div><div class="g-op">${q.op.map((o, i) => `<button data-o="${o}"><kbd>${i + 1}</kbd>${o}</button>`).join('')}</div><div class="g-foot"><button class="ghost" data-o="">Pular</button><button class="ghost" data-stop>Encerrar</button></div><div class="g-line"><i style="width:${k / 80 * 100}%"></i></div>`; tick(); };
  const pick = o => { a.push(o); if (++k >= 80) fim(); else show(); };
  const tick = () => { const r = Math.ceil((end - Date.now()) / 1000), c = $('[data-c]', g); if (c) c.textContent = mmss(Math.max(0, r)); if (r <= 0) fim(); };
  const fim = () => {
    clearInterval(iv); const ok = a.filter((o, i) => o === qs[i].r).length, bad = a.filter((o, i) => o && o !== qs[i].r).length, s = ok - bad; if (ok + bad) { const t = T0(X.S); t.prova.push({ d: X.today(), s, ok, bad }); X.bump(); X.save(); }
    const er = a.map((o, i) => [qs[i], o]).filter(([q, o]) => o && o !== q.r);
    qs = null; g.innerHTML = `<div class="g-end"><b class="g-big">${s}</b><p>${ok} certas, ${bad} erradas, ${80 - ok - bad} em branco.</p>${er.length ? `<details><summary>Rever as erradas</summary><table class="t"><thead><tr><th>Conta</th><th>Sua resposta</th><th>Certa</th></tr></thead><tbody>${er.map(([q, o]) => `<tr><td>${q.q}</td><td>${o}</td><td>${q.r}</td></tr>`).join('')}</tbody></table></details>` : ''}<div class="row"><button class="primary" data-go>Fazer de novo</button><a class="btn" href="#/treino">Voltar ao Treino</a></div></div>`;
  };
  const key = e => { if (qs && /^[1-4]$/.test(e.key)) { e.preventDefault(); pick(qs[k].op[+e.key - 1]); } };
  g.addEventListener('click', e => { const o = e.target.closest('[data-o]'); if (o) pick(o.dataset.o); else if (e.target.closest('[data-stop]')) fim(); else if (e.target.closest('[data-go]')) start(); });
  document.addEventListener('keydown', key);
  g.innerHTML = '<div class="g-end"><p>Escolha com o mouse, com o toque ou com as teclas 1 a 4. Seis segundos por conta é o ritmo de quem termina.</p><button class="primary lg" data-go>Começar a prova</button></div>';
  return () => { clearInterval(iv); document.removeEventListener('keydown', key); };
}
function questoes(g, X) {
  const all = X.TR.itens; let tema = all.some(x => x.tema === g.dataset.tema) ? g.dataset.tema : '', cur = all.find(x => x.id === g.dataset.q);
  const list = () => all.filter(x => !tema || x.tema === tema), st = id => T0(X.S).q[id];
  const pick = () => { const xs = list(), rest = xs.filter(x => !st(x.id)?.ok && x !== cur); cur = rest.length ? rest[0] : xs[(xs.indexOf(cur) + 1) % xs.length]; };
  if (!cur) pick();
  const show = () => {
    const n = ['', 'Fácil', 'Média', 'Difícil'][cur.nivel], xs = list();
    g.innerHTML = `<div class="filters">${[['', 'Todos os temas'], ...Object.entries(X.TR.temas)].map(([k, l]) => `<button class="chip ${k === tema ? 'on' : ''}" aria-pressed="${k === tema}" data-tema="${k}">${l}</button>`).join('')}</div>
      <div class="card qz"><div class="qz-h"><span>${X.TR.temas[cur.tema]}, ${n.toLowerCase()}</span>${st(cur.id)?.ok ? '<span class="badge E">Já resolvida</span>' : ''}</div><p class="qz-q">${X.esc(cur.q)}</p>
      <form class="qz-f"><input name="r" inputmode="text" autocomplete="off" placeholder="Ex.: 1/3, 0,25 ou 12%" aria-label="Sua resposta"><button class="primary">Conferir</button><button type="button" class="ghost" data-see>Ver a resposta</button></form><div data-res role="status"></div></div>
      <div class="qz-grid" aria-label="Lista de questões">${xs.map(x => `<button data-id="${x.id}" class="${st(x.id)?.ok ? 'ok' : st(x.id) ? 'tried' : ''} ${x === cur ? 'cur' : ''}" aria-label="Questão ${all.indexOf(x) + 1}${st(x.id)?.ok ? ', resolvida' : ''}">${all.indexOf(x) + 1}</button>`).join('')}</div>`;
  };
  const res = (ok, seen) => {
    const q = T0(X.S).q, e = q[cur.id] || (q[cur.id] = { n: 0 }); if (!seen) { e.n++; if (ok && !e.ok) { e.ok = 1; X.bump(); } } else e.seen = 1; e.d = X.today(); X.save();
    $('[data-res]', g).innerHTML = ok || seen ? `<div class="qz-a ${ok ? 'ok' : ''}"><b>${ok ? 'Certo.' : 'Resposta:'} ${X.esc(cur.forma)}</b><p>${X.esc(cur.ex)}</p><div class="row"><button class="primary" data-next>Próxima questão</button><a class="btn" href="#/ch/${cur.cap}">Estudar ${X.esc(X.shortTitle(X.CH[cur.cap]))}</a></div></div>` : '<div class="qz-a no"><b>Ainda não.</b><p>Reveja a conta e tente de novo, ou veja a resposta.</p></div>';
    if (ok) { g.querySelector('.qz-grid .cur')?.classList.add('ok'); X.celebrate($('[data-res] b', g)); }
  };
  g.addEventListener('submit', e => { e.preventDefault(); const p = parseNum(e.target.r.value); if (!p) { $('[data-res]', g).innerHTML = '<div class="qz-a no"><b>Escreva um número.</b><p>Vale fração (1/3), decimal (0,25) ou porcentagem (12%).</p></div>'; return; } res(right(p, cur.r)); });
  g.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if ('tema' in b.dataset) { tema = b.dataset.tema; if (!list().includes(cur)) { cur = null; pick(); } show(); } else if (b.dataset.id) { cur = all.find(x => x.id === b.dataset.id); show(); } else if ('see' in b.dataset) res(false, true); else if ('next' in b.dataset) { pick(); show(); $('input', g).focus(); } });
  show();
}
