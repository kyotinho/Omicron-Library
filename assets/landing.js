// Página inicial: apresentação, catálogo dos 24 capítulos, carreiras, como é uma lição, fontes e perguntas. Nenhuma ferramenta mora aqui.
import { dotsFigure } from './extras.js';
const REPO = 'https://github.com/kyotinho/Omicron-Library';
const ITEM = id => '#/item/' + encodeURIComponent(id), DAYS = [1, 3, 7, 16, 35, 90, 180], AREAS = { mat: 'Matemática', prob: 'Probabilidade', prog: 'Programação', ml: 'Machine Learning', fin: 'Finanças' };
export const HAS = { exercicio: 120, codigo: 6, entrevista: 124 }; // lições com cada bloco; conferido em tests/inicial.test.mjs
export const tempo = m => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}` : `${m} min`);
const first = t => t.split(/(?<=\.)\s/)[0];
const ui = { area: '', open: new Set() }; // continua igual quando você abre uma lição e volta

function card(X, c) {
  const ch = X.CH[c], ls = ch.lessons, st = X.stats(ls.map(l => l.id)), open = ui.open.has(c);
  return `<article class="cap ${open ? 'open' : ''}" data-area="${ch.area}" data-code="${c}" ${ui.area && ui.area !== ch.area ? 'hidden' : ''}><p class="area-l"><span class="gl" aria-hidden="true">${X.GLYPH[ch.area]}</span>${AREAS[ch.area]}</p>
    <h3><a href="#/ch/${c}">${X.esc(X.shortTitle(ch))}</a></h3><p class="mt">${ls.length} lições, ${tempo(ls.reduce((a, l) => a + l.minutes, 0))}</p><p class="cap-p">${X.bar(st.p)}<span>${st.done} de ${st.total} concluídas</span></p>
    <ol id="ls-${c}">${ls.map((l, i) => `<li ${i > 2 ? 'class="x"' : ''}><a href="${ITEM(l.id)}">${X.esc(l.title)}${X.isDone(l.id) ? '<span class="ok">Concluída</span>' : ''}</a></li>`).join('')}</ol>
    ${ls.length > 3 ? `<button class="mais" data-more="${c}" aria-expanded="${open}" aria-controls="ls-${c}">${open ? 'Mostrar menos' : `Ver as ${ls.length}`}</button>` : ''}</article>`;
}
export async function pageLanding(X) {
  const p = X.profile(), chs = X.C.chapters, n = chs.reduce((a, c) => a + c.lessons.length, 0), nx = X.firstLesson(p), by = s => X.ORDER.filter(i => X.ITEMS[i].src === s).length;
  const O3 = await X.chapter('O3'), win = O3[2].topics[0].blocks, how = O3[0].topics[0], hb = how.blocks, how0 = O3[0].id, li = X.CH.O3.lessons;
  const start = X.active ? 'Continuar estudando' : 'Começar agora';
  const steps = [
    ['Resumo', 'Em todas as lições', `<p>${X.fmt(hb['Resumo'])}</p><div class="blk pt"><div class="lab">Ponto central</div><div>${X.fmt(hb['Ponto central'])}</div></div>`],
    ['Exercício', `Em ${HAS.exercicio} das ${n}, com gabarito`, X.reveal(hb['Exercício'], hb['Gabarito'], '')],
    ['Código', `Em ${HAS.codigo} das ${n} e em 56 aulas do Quantopian`, X.code(hb['Código'])],
    ['Entrevista', `Em ${HAS.entrevista} das ${n}`, `<p>${X.fmt(hb['Entrevista'])}</p>`],
    ['Revisão', 'Sozinha, depois que você conclui', `<p>Ao concluir, a lição volta para você em 1 dia. Se lembrar bem, o intervalo cresce até 180 dias.</p><ol class="revs" aria-label="Intervalos de revisão, em dias">${DAYS.map(d => `<li style="--x:${(Math.sqrt(d / 180) * 100).toFixed(1)}%"><i></i>${d}</li>`).join('')}</ol><p class="muted">Dias depois de concluir.</p>`],
  ];
  const faq = [
    ['Preciso pagar ou criar conta?', 'Não. Tudo está aberto e não há cadastro.'],
    ['Onde fica meu progresso?', 'Neste navegador. Em Ajustes você exporta uma cópia e importa em outro aparelho.'],
    ['Preciso saber programar?', 'Não para começar. O capítulo Fundamentos de Python parte do início, e os de matemática começam em Cálculo.'],
    ['Quanto tempo leva?', `As ${n} lições somam cerca de ${Math.round(chs.flatMap(c => c.lessons).reduce((a, l) => a + l.minutes, 0) / 60)} horas, pela duração estimada de cada uma. Os exercícios e as revisões ficam por fora dessa conta.`],
    ['O conteúdo é copiado de cursos?', 'Não. As notas são escritas em português sobre fontes conhecidas, e cada lição aponta para a original. Seis capítulos são da própria Omicron.'],
    ['Funciona sem internet?', 'Depois da primeira visita, sim, para as páginas e lições que você já abriu.'],
    ['Isto é recomendação de investimento?', 'Não. É material de estudo, e os simuladores usam dados simulados.'],
  ];
  return `<div class="home">
  <section class="hero dark"><div class="wrap"><h1>Tudo para virar quant, em um caminho só.</h1><p class="sub">${n} lições em português, com exercícios resolvidos e perguntas de entrevista. Sem cadastro.</p><div class="cta"><a class="btn primary lg" data-start href="${ITEM(nx.id)}">${start}</a><button class="btn lg" data-scroll="capitulos">Ver os capítulos</button></div>
    <div class="win"><div class="win-l"><b>${X.esc(X.shortTitle(X.CH.O3))}</b><ol>${li.map((l, i) => `<li class="${i === 2 ? 'on' : ''}"><a href="${ITEM(l.id)}">${X.esc(l.title)}</a></li>`).join('')}</ol></div>
      <div><h2>${X.esc(li[2].title)}</h2><p>${X.fmt(first(win['Resumo']))}</p><p class="ctr">${X.fmt(win['Ponto central'])}</p><p>${X.fmt(win['Exercício'])}</p><a class="lk" href="${ITEM(li[2].id)}">Abrir esta lição</a></div>
      <figure>${dotsFigure(3)}<figcaption>Sharpe de 100 estratégias simuladas, todas puro acaso. A melhor está em vermelho.</figcaption></figure></div></div></section>
  <section class="cat light" id="capitulos"><div class="wrap"><div class="cat-h"><h2>${chs.length} capítulos, abertos desde o primeiro dia</h2><p class="sub">Na ordem de <span data-who>${X.esc(p.name)}</span>. <button class="ghost small lk" data-scroll="carreiras">Mudar a carreira</button></p>
      <div class="pills" role="group" aria-label="Filtrar por área"><button data-area-f="" aria-pressed="${!ui.area}">Todos</button>${Object.entries(AREAS).map(([a, t]) => `<button data-area-f="${a}" aria-pressed="${ui.area === a}">${t} (${chs.filter(c => c.area === a).length})</button>`).join('')}</div></div><p class="sr" role="status" data-count></p>
    <div class="caps">${X.order(p).map(c => card(X, c)).join('')}</div></div></section>
  <section class="car dark" id="carreiras"><div class="wrap"><h2>Escolha a carreira e a ordem muda</h2><p class="sub">São os mesmos ${chs.length} capítulos. Muda o que vem primeiro e o que é opcional.</p>
    <div class="pills" role="group" aria-label="Carreira">${X.C.profiles.map(x => `<button data-pf="${x.id}" aria-pressed="${x.id === p.id}">${X.esc(x.name)}</button>`).join('')}</div><p class="car-d" data-pfd></p><ol class="seq" data-seq aria-label="Dez primeiros capítulos"></ol><div class="cta"><button class="btn primary lg" data-usar data-go="#/trilha"></button><button class="btn lg" data-scroll="capitulos">Ver os capítulos nesta ordem</button></div></div></section>
  <section class="light" id="licao"><div class="wrap how"><div><h2>Como é uma lição</h2><p class="sub">Um pedaço de cada parte, tirado da lição <a href="${ITEM(how0)}">${X.esc(li[0].title)}</a>.</p><div class="how-t" role="tablist" aria-label="Partes da lição">${steps.map(([t, d], i) => `<button role="tab" id="ht-${i}" aria-controls="hp-${i}" aria-selected="${!i}" tabindex="${i ? -1 : 0}"><b>${t}</b><span>${d}</span></button>`).join('')}</div></div>
    <div class="how-v">${steps.map(([t, d, h], i) => `<div role="tabpanel" id="hp-${i}" aria-labelledby="ht-${i}" ${i ? 'hidden' : ''}><h3>${t}</h3>${h}<p class="src">${d}.</p></div>`).join('')}</div></div></section>
  <section class="dark" id="fontes"><div class="wrap fontes"><div><h2>De onde vem o conteúdo</h2><p>As notas são escritas em português sobre fontes conhecidas, e cada lição aponta para a original. Os capítulos da Omicron são próprios.</p><p>O código do site é público. <a href="${REPO}" target="_blank" rel="noopener">Ver no GitHub</a> ou <a href="${REPO}/issues" target="_blank" rel="noopener">avisar de um erro</a>.</p></div>
    <table class="t"><thead><tr><th>Fonte</th><th>O que você encontra</th><th class="num">Itens</th></tr></thead><tbody>${[['QuantFrame', 'Notas de matemática, finanças e programação', by('qf')], ['Omicron', 'Gregas, juros, backtesting, ML, firmas e produção', by('om')], ['Quantopian', 'Notas das aulas públicas, com exercícios próprios', by('qp')], ['QuantEcon', 'Resumos e lista das aulas abertas', by('qe')], ['Recursos', 'Plataformas, cursos, dados, papers e sites de treino', by('rc')]].map(([a, b, c]) => `<tr><td><b>${a}</b></td><td>${b}</td><td class="num">${c}</td></tr>`).join('')}</tbody></table></div></section>
  <section class="light" id="perguntas"><div class="wrap"><h2>Perguntas frequentes</h2><div class="faq">${faq.map(([q, a]) => `<details><summary>${q}<span class="chev" aria-hidden="true"></span></summary><p>${a}</p></details>`).join('')}</div></div></section>
  <section class="end dark"><div class="wrap"><h2>${X.active ? 'Volte de onde parou' : 'Comece pela primeira lição'}</h2><p class="sub" data-first>${X.esc(nx.title)}</p><a class="btn primary lg" data-start href="${ITEM(nx.id)}">${start}</a><small>O progresso fica salvo neste navegador.</small></div></section>
  </div>`;
}
export function mountLanding(root, X) {
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)], caps = $('.caps');
  // filtro por área e listas completas
  $('.cat .pills').addEventListener('click', e => { const b = e.target.closest('[data-area-f]'); if (!b) return; ui.area = b.dataset.areaF; $$('[data-area-f]').forEach(x => x.setAttribute('aria-pressed', x === b)); let n = 0; $$('.cap').forEach(c => { c.hidden = !!ui.area && c.dataset.area !== ui.area; if (!c.hidden) n++; }); $('[data-count]').textContent = `${n} ${n > 1 ? 'capítulos' : 'capítulo'}`; });
  caps.addEventListener('click', e => { const b = e.target.closest('[data-more]'); if (!b) return; const c = b.dataset.more, open = !ui.open.has(c); ui.open[open ? 'add' : 'delete'](c); b.closest('.cap').classList.toggle('open', open); b.setAttribute('aria-expanded', open); b.textContent = open ? 'Mostrar menos' : `Ver as ${X.CH[c].lessons.length}`; });
  // carreira: reordena o catálogo e, para quem ainda não começou, muda a primeira lição
  const show = p => {
    const o = X.order(p), f = X.firstLesson(p); $('[data-who]').textContent = p.name; $('[data-pfd]').textContent = p.desc; o.forEach(c => caps.append($(`.cap[data-code="${c}"]`)));
    $('[data-seq]').innerHTML = o.slice(0, 10).map(c => `<li><a href="#/ch/${c}">${X.esc(X.shortTitle(X.CH[c]))}</a></li>`).join('');
    const b = $('[data-usar]'); b.dataset.pick = p.id; b.textContent = `Seguir a trilha de ${p.name}`; if (!X.active) { $('[data-first]').textContent = f.title; $$('[data-start]').forEach(a => (a.href = ITEM(f.id))); }
  };
  show(X.profile());
  $('.car .pills').addEventListener('click', e => { const b = e.target.closest('[data-pf]'); if (!b) return; $$('[data-pf]').forEach(x => x.setAttribute('aria-pressed', x === b)); show(X.C.profiles.find(x => x.id === b.dataset.pf)); });
  // partes da lição
  const tabs = $$('[role="tab"]'), pick = i => tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; $(`#hp-${k}`).hidden = k !== i; });
  tabs.forEach((t, i) => { t.onclick = () => pick(i); t.onkeydown = e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const k = (i + d + tabs.length) % tabs.length; pick(k); tabs[k].focus(); } }; });
}
