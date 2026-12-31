// Página inicial da plataforma.
import { gbm, rng, normals, probBelow, inv, noiseSharpes, expMaxSharpe } from './quant.js';
import { nf, pf, calm } from './charts.js';
import { sparkSVG } from './lab.js';
import { mapHTML, mountMap, swapMap } from './mapa.js';
import { conta, parseNum } from './treino.js';
const REPO = 'https://github.com/kyotinho/Omicron-Library';
export const PLANS = [['Conta e sincronização', 'Continuar no celular de onde parou no computador.'], ['Dados reais da B3 no Laboratório', 'Rodar os simuladores com séries históricas.'], ['Python no navegador', 'Resolver os exercícios sem instalar nada.'], ['Comunidade', 'Tirar dúvidas e revisar projetos em grupo.']];

export function pageLanding(X) {
  const p = X.profile(), started = X.active, n = X.C.chapters.reduce((a, c) => a + c.lessons.length, 0), nx = X.firstLesson(p);
  const cta = started ? `<a class="lp-btn solid" href="#/hoje">Continuar estudando</a><a class="lp-btn ghost" href="#/trilha">Ver minha trilha</a>` : `<button class="lp-btn solid" data-scroll="perfis">Começar agora</button><button class="lp-btn ghost" data-scroll="licao">Experimentar uma lição</button>`;
  const links = [['licao', 'Experimente'], ['areas', 'O que tem'], ['perfis', 'Carreiras'], ['fontes', 'De onde vem']];
  const by = s => X.ORDER.filter(i => X.ITEMS[i].src === s).length, proj = Object.values(X.C.roteiros).reduce((a, r) => a + r.projects.length, 0);
  return `<div class="lp">
  <header class="lp-nav lp-wrap"><a class="lp-brand" href="#/" aria-label="Omicron, página inicial">${X.logo}</a>
    <nav class="lp-links" id="lpMenu" aria-label="Seções">${links.map(([k, t]) => `<button class="lp-link" data-scroll="${k}">${t}</button>`).join('')}</nav>
    <a class="lp-btn small outline" href="#/hoje">Abrir o app</a><button class="lp-burger" aria-expanded="false" aria-controls="lpMenu" data-burger>Menu</button></header>
  <section class="hero" data-hero>
    <div class="hero-t lp-wrap"><h1>Tudo para virar quant, em um caminho só.</h1><p>Aulas, simuladores, treino de entrevista e projetos, em português e na ordem da carreira que você escolher.</p><div class="lp-cta">${cta}</div></div>
    <canvas aria-hidden="true"></canvas>
    <div class="hero-c lp-wrap"><div class="hero-k"><p class="hero-say"><span data-say></span></p><p class="hero-key"><span><i style="background:#ffd369"></i>terminou com ganho</span><span><i style="background:#8d99ab"></i>terminou com perda</span></p><div class="hero-s">
      <label class="ctl"><span>Volatilidade<output data-o="sigma"></output></span><input type="range" data-h="sigma" min="5" max="60" step="1" value="25"></label>
      <label class="ctl"><span>Retorno esperado<output data-o="mu"></output></span><input type="range" data-h="mu" min="-10" max="30" step="1" value="8"></label>
      <button class="lp-link" data-again>Sortear de novo</button></div></div></div>
  </section>
  <section class="lp-sec lp-wrap try" id="licao"><div><h2>Experimente uma lição agora</h2><p class="lp-lead">Você testou 100 estratégias por um ano. Nenhuma tem habilidade: todas são puro acaso. Qual Sharpe você espera ver na <em>melhor</em> delas?</p>
    <div class="try-o" role="group" aria-label="Respostas">${[['0', 'Perto de 0'], ['1', 'Perto de 1'], ['2.5', 'Perto de 2,5'], ['5', 'Perto de 5']].map(([v, t]) => `<button data-try="${v}">${t}</button>`).join('')}</div><div class="try-a" data-ans role="status"></div></div>
    <div class="try-v" data-dots aria-hidden="true"></div></section>
  <section class="lp-sec lp-wrap" id="areas"><h2>Quatro áreas, um progresso só</h2><p class="lp-lead">A Library, que era o app inteiro, agora é uma parte da Omicron.</p>
    <div class="areas">
      <article class="ar ar-lib"><div><h3>Library</h3><p>${n} lições em ${X.C.chapters.length} capítulos, com resumo, exercício, código e pergunta de entrevista. O que você conclui volta para revisão em 1, 3, 7, 16, 35, 90 e 180 dias.</p><a href="#/trilha">Abrir a trilha</a></div>
        <ol class="ar-rev" aria-label="Intervalos de revisão">${[1, 3, 7, 16, 35, 90, 180].map(d => `<li style="--x:${(Math.sqrt(d / 180) * 100).toFixed(1)}%"><i></i><span>${d}</span></li>`).join('')}</ol></article>
      <article class="ar ar-lab"><div class="ar-sp">${sparkSVG('opcoes')}</div><h3>Laboratório</h3><p>Sete simuladores: backtest, opções, Monte Carlo, Kelly, carteira, título e o Sharpe do acaso. Mexa em um número e veja o resto mudar.</p><a href="#/lab">Abrir o Laboratório</a></article>
      <article class="ar ar-tr"><h3>Treino</h3><form class="ar-q" data-mini><label for="mini" data-mq></label><input id="mini" inputmode="numeric" autocomplete="off" aria-describedby="minis"><span id="minis" data-ms role="status">Digite a resposta</span></form><p>Contas contra o relógio, prova de 80 em 8 minutos e ${X.TR.itens.length} questões de entrevista explicadas.</p><a href="#/treino">Abrir o Treino</a></article>
      <article class="ar ar-ca"><div><h3>Carreira</h3><p>Roteiro por fases, ${proj} projetos de portfólio e o que cai na entrevista de cada perfil.</p><a href="#/projetos">Ver os projetos</a></div><figure><figcaption>Um projeto de Quant Developer</figcaption><blockquote>${X.esc(X.C.roteiros.developer.projects[0])}</blockquote></figure></article>
    </div></section>
  <section class="lp-sec lp-wrap" id="perfis"><h2>Escolha a carreira e veja o caminho mudar</h2><div class="pf-tabs" role="group" aria-label="Carreiras">${X.C.profiles.map(x => `<button data-pf="${x.id}" aria-pressed="${x.id === p.id}">${X.esc(x.name)}</button>`).join('')}</div>
    <div class="pf-d" data-pfd></div><div data-mapbox>${mapHTML(X, p)}</div></section>
  <section class="lp-sec lp-wrap fontes" id="fontes"><div><h2>De onde vem o conteúdo</h2><p>A Omicron não copia cursos. As notas são escritas em português sobre fontes conhecidas, e cada lição aponta para a original.</p><p>Os capítulos da Omicron são próprios, e os números dos exemplos e das questões foram conferidos por código. O código do site está público.</p><p><a href="${REPO}" target="_blank" rel="noopener">Ver o código no GitHub</a><br><a href="${REPO}/issues" target="_blank" rel="noopener">Avisar de um erro ou mandar uma sugestão</a></p></div>
    <table class="t"><thead><tr><th>Fonte</th><th>O que você encontra</th><th class="num">Itens</th></tr></thead><tbody>${[['QuantFrame', 'Notas de matemática, finanças e programação', by('qf')], ['Omicron', 'Gregas, juros, backtesting, ML, firmas e produção', by('om')], ['Quantopian', 'Notas das aulas públicas, com exercícios próprios', by('qp')], ['QuantEcon', 'Resumos e lista das aulas abertas', by('qe')], ['Recursos', 'Plataformas, cursos, dados, papers e sites de treino', by('rc')]].map(([a, b, c]) => `<tr><td><b>${a}</b></td><td>${b}</td><td class="num">${c}</td></tr>`).join('')}</tbody></table></section>
  <section class="lp-sec lp-wrap planos"><h2>O que vem depois</h2><p class="lp-lead">Ainda não existe. É a direção do projeto.</p><dl>${PLANS.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></section>
  <section class="lp-end lp-wrap"><h2>${started ? 'Sua próxima lição' : 'Sua primeira lição'}</h2><p data-first>${X.esc(nx.title)}</p><a class="lp-btn solid" data-firsta href="#/item/${encodeURIComponent(nx.id)}">${started ? 'Continuar' : 'Começar agora'}</a><small>Sem cadastro. O progresso fica salvo neste navegador.</small></section>
  <footer class="lp-foot lp-wrap"><span>Omicron ${X.VERSION}</span><span>Material de estudo. Não é recomendação de investimento.</span><a href="#/novidades">Novidades</a></footer></div>`;
}
export function mountLanding(root, X) {
  const off = [hero(root.querySelector('[data-hero]'))], $ = s => root.querySelector(s);
  $('[data-burger]').onclick = e => { const o = $('.lp-nav').classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', o); };
  $('#lpMenu').addEventListener('click', () => { $('.lp-nav').classList.remove('open'); $('[data-burger]').setAttribute('aria-expanded', false); });
  // lição de amostra: 100 Sharpes de puro acaso
  const box = $('[data-dots]'), dots = seed => { const s = noiseSharpes({ n: 100, seed }), b = Math.max(...s), lv = {}, lo = -3.4, hi = 3.4; box.innerHTML = s.map(v => { const k = Math.round((v - lo) / (hi - lo) * 34), h = (lv[k] = (lv[k] || 0) + 1); return `<i class="${v === b ? 'best' : ''}" style="--x:${(k / 34 * 100).toFixed(1)}%;--y:${h};--d:${Math.round((k + h) * 14)}ms"></i>`; }).join('') + `<span class="ax">${[-3, -2, -1, 0, 1, 2, 3].map(t => `<u style="--x:${((t - lo) / (hi - lo) * 100).toFixed(1)}%">${nf(t, 0)}</u>`).join('')}</span>`; return b; };
  let best = dots(3);
  root.querySelectorAll('[data-try]').forEach(b => (b.onclick = () => {
    const ok = b.dataset.try === '2.5'; root.querySelectorAll('[data-try]').forEach(x => { x.className = x.dataset.try === '2.5' ? 'ok' : x === b ? 'no' : ''; }); box.classList.add('go');
    $('[data-ans]').innerHTML = `<p><b>${ok ? 'Isso.' : 'É mais do que parece.'}</b> O valor esperado é ${nf(expMaxSharpe(100), 1)}. Neste sorteio a melhor chegou a <span data-b>${nf(best, 1)}</span>, sem nenhuma habilidade. Um Sharpe só diz algo quando você sabe quantas tentativas vieram antes.</p><p class="try-l"><button data-re>Sortear outras 100</button><a href="#/item/${encodeURIComponent('om:O3:3')}">Abrir a lição completa</a><a href="#/lab/ruido">Mexer no simulador</a></p>`;
    $('[data-re]').onclick = () => { best = dots(1 + Math.floor(Math.random() * 1e6)); $('[data-b]').textContent = nf(best, 1); };
  }));
  // mini treino
  let c, k = 0; const inp = $('#mini'), nq = () => { c = conta(); $('[data-mq]').textContent = c[0]; inp.value = ''; }; nq();
  inp.oninput = () => { if (parseNum(inp.value)?.v === c[1]) { k++; $('[data-ms]').textContent = k === 1 ? 'Certo. Outra?' : `${k} seguidas`; nq(); } }; $('[data-mini]').onsubmit = e => e.preventDefault();
  // perfis
  const mb = $('[data-mapbox]'); let un = mountMap(mb);
  const desc = p => { const f = X.firstLesson(p), cur = X.active && p.id === X.S.profile; $('[data-pfd]').innerHTML = `<p>${X.esc(p.desc)} <span>Começa por ${X.esc(X.shortTitle(X.CH[f.ch]))}.</span></p><button class="lp-btn solid" data-pick="${p.id}" data-go="#/hoje">${cur ? 'Continuar' : 'Começar'} como ${X.esc(p.name)}</button>`; if (!X.active) { $('[data-first]').textContent = f.title; $('[data-firsta]').href = '#/item/' + encodeURIComponent(f.id); } }; desc(X.profile());
  $('.pf-tabs').onclick = e => { const b = e.target.closest('[data-pf]'); if (!b) return; root.querySelectorAll('[data-pf]').forEach(x => x.setAttribute('aria-pressed', x === b)); const p = X.C.profiles.find(x => x.id === b.dataset.pf); un && un(); un = swapMap(mb, mapHTML(X, p), mountMap); desc(p); };
  off.push(() => un && un()); return () => off.forEach(f => f && f());
}
/* Leque de Monte Carlo: os mesmos sorteios são redesenhados quando você muda os parâmetros */
function hero(root) {
  const cv = root.querySelector('canvas'), g = cv.getContext('2d'), N = 170, M = 90, st = { sigma: 25, mu: 8 }; let W, H, Z, prog = 1, raf = 0, hover = -1;
  const roll = seed => { const z = normals(rng(seed)), d = Math.sqrt(1 / M); Z = Array.from({ length: N }, () => { const a = new Float32Array(M + 1); for (let t = 1; t <= M; t++) a[t] = a[t - 1] + d * z(); return a; }); };
  let LO, HI; const geo = () => { const wide = W > 860; return { x0: wide ? Math.max(24, (W - 1120) / 2) : 14, x1: W - (wide ? Math.max(130, (W - 1120) / 2 + 70) : 64), top: wide ? 30 : 10, bot: H - (wide ? 70 : 14) }; };
  const yOf = (l, q) => q.bot - (l - LO) / (HI - LO) * (q.bot - q.top), val = (i, t) => { const s = st.sigma / 100; return (st.mu / 100 - s * s / 2) * t / M + s * Z[i][t]; };
  const draw = () => {
    const q = geo(), k = Math.max(1, Math.round(M * Math.min(1, prog / .8))), hp = Math.max(0, (prog - .7) / .3), X = t => q.x0 + (q.x1 - q.x0) * t / M; g.clearRect(0, 0, W, H); g.lineWidth = 1; g.lineJoin = 'round';
    for (const up of [0, 1]) { g.beginPath(); for (let i = 0; i < N; i++) { if ((val(i, M) >= 0) !== !!up || i === hover) continue; g.moveTo(X(0), yOf(0, q)); for (let t = 1; t <= k; t++) g.lineTo(X(t), yOf(val(i, t), q)); } g.strokeStyle = up ? 'rgba(255,211,105,.26)' : 'rgba(170,184,204,.20)'; g.stroke(); }
    g.setLineDash([3, 5]); g.strokeStyle = 'rgba(238,238,238,.35)'; g.beginPath(); g.moveTo(X(0), yOf(0, q)); g.lineTo(q.x1, yOf(0, q)); g.stroke(); g.setLineDash([]);
    if (hp > 0) { const B = 30, c = new Array(B).fill(0), h = (q.bot - q.top) / B; for (let i = 0; i < N; i++) { c[Math.max(0, Math.min(B - 1, Math.floor((val(i, M) - LO) / (HI - LO) * B)))]++; } const mx = Math.max(...c, 12), w = W - q.x1 - (W > 860 ? 34 : 16); c.forEach((v, b) => { if (!v) return; const mid = LO + (b + .5) / B * (HI - LO); g.fillStyle = mid >= 0 ? '#FFD369' : '#8d99ab'; g.fillRect(q.x1 + 8, q.bot - (b + 1) * h + 1, v / mx * w * hp, h - 2); }); }
    if (hover >= 0) { g.beginPath(); g.moveTo(X(0), yOf(0, q)); for (let t = 1; t <= M; t++) g.lineTo(X(t), yOf(val(hover, t), q)); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); const e = val(hover, M), y = yOf(e, q), s = `${e >= 0 ? '+' : '−'}${nf(Math.abs((Math.exp(e) - 1) * 100), 0)}%`; g.font = '600 15px Commissioner, sans-serif'; const tw = g.measureText(s).width; g.fillStyle = '#222831'; g.fillRect(q.x1 - tw - 14, y - 27, tw + 12, 22); g.fillStyle = '#fff'; g.fillText(s, q.x1 - tw - 8, y - 11); }
  };
  const say = () => { const m = st.mu / 100, s = st.sigma / 100, p5 = Math.exp(m - s * s / 2 + s * inv(.05)) - 1; root.querySelector('[data-o="sigma"]').textContent = st.sigma + '%'; root.querySelector('[data-o="mu"]').textContent = nf(st.mu, 0) + '%'; root.querySelector('[data-say]').innerHTML = `Um ano de um investimento, simulado ${N} vezes. Com estes números, a chance de terminar no prejuízo é de <b>${pf(probBelow({ mu: m, sigma: s, T: 1 }), 0)}</b>, e nos piores 5% dos casos ${p5 < 0 ? `você perde <b>${pf(-p5, 0)}</b> ou mais` : `você ainda ganha até <b>${pf(p5, 0)}</b>`}.`; };
  const play = () => { cancelAnimationFrame(raf); if (calm()) { prog = 1; return draw(); } const t0 = performance.now(), f = t => { prog = Math.min(1, (t - t0) / 2200); prog = 1 - (1 - prog) ** 2; draw(); if (t - t0 < 2200) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); };
  const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; [LO, HI] = W > 860 ? [Math.log(.36), Math.log(3.7)] : [Math.log(.42), Math.log(2.5)]; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); draw(); };
  roll(8); root.addEventListener('input', e => { const k = e.target.dataset.h; if (k) { st[k] = +e.target.value; e.target.style.setProperty('--v', (st[k] - e.target.min) / (e.target.max - e.target.min) * 100 + '%'); cancelAnimationFrame(raf); prog = 1; draw(); say(); } });
  root.querySelectorAll('input').forEach(i => i.style.setProperty('--v', (i.value - i.min) / (i.max - i.min) * 100 + '%'));
  root.querySelector('[data-again]').onclick = () => { hover = -1; roll(1 + Math.floor(Math.random() * 1e6)); play(); };
  cv.addEventListener('pointermove', e => { if (prog < 1) return; const r = cv.getBoundingClientRect(), q = geo(), t = Math.round((e.clientX - r.left - q.x0) / (q.x1 - q.x0) * M); let b = -1, bd = 26; if (t > 2) for (let i = 0; i < N; i++) { const d = Math.abs(yOf(val(i, Math.min(M, t)), q) - (e.clientY - r.top)); if (d < bd) { bd = d; b = i; } } if (b !== hover) { hover = b; draw(); } });
  cv.addEventListener('pointerleave', () => { if (hover >= 0) { hover = -1; draw(); } });
  const ro = new ResizeObserver(size); ro.observe(cv); size(); say(); play();
  return () => { cancelAnimationFrame(raf); ro.disconnect(); };
}
