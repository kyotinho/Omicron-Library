// Aba Ferramentas: os 10 cartões, cada um com uma prévia feita pela própria ferramenta.
import { LABS } from './lab.js';
import { conta, prova, questaoDoDia } from './treino.js';

export const JOGOS = [
  { id: 'contas', name: 'Contas de cabeça', q: 'Quantas contas você acerta em dois minutos?', ch: 'O4', href: '#/treino/contas' },
  { id: 'prova', name: '80 em 8', q: 'Oitenta contas em oito minutos, no formato comum em testes de trading.', ch: 'O4', href: '#/treino/prova' },
  { id: 'questoes', name: 'Questões de entrevista', q: 'Probabilidade, estatística e mercado, com a explicação de cada resposta.', ch: 'M4', href: '#/treino/questoes' },
];
export const TOOLS = [...LABS.map(l => ({ id: l.id, name: l.name, q: l.q, ch: l.chs[0], href: `#/lab/${l.id}`, lab: l })), ...JOGOS];

export function pageTools(X) {
  const t = X.S.treino || {}, best = a => (a && a.length ? Math.max(...a.map(z => z.s)) : null), done = X.TR.itens.filter(x => t.q?.[x.id]?.ok).length;
  const mine = { contas: best(t.contas) !== null && `Seu recorde é ${best(t.contas)}.`, prova: best(t.prova) !== null && `Sua melhor nota é ${best(t.prova)}.`, questoes: done > 0 && `${done} de ${X.TR.itens.length} resolvidas.` };
  const view = o => {
    if (o.lab) return `<div class="tv-k" data-k></div><div class="tv-c" data-c></div>`;
    if (o.id === 'contas') { const [q] = conta(); return `<div class="tv-g"><p class="tv-t"><span>2:00</span><span>0 certas</span></p><b>${q}</b><span class="tv-in"></span></div>`; }
    if (o.id === 'prova') { const p = prova(); return `<div class="tv-g"><p class="tv-t"><span>8:00</span><span>Conta 1 de 80</span></p><b>${p.q}</b><span class="tv-op">${p.op.map(x => `<span>${x}</span>`).join('')}</span></div>`; }
    const qd = questaoDoDia(X.TR.itens, X.today()); return `<div class="tv-g tv-q"><p class="tv-t"><span>${X.TR.temas[qd.tema]}</span><span>${X.TR.itens.length} questões</span></p><p>${X.esc(qd.q)}</p></div>`;
  };
  return `${X.band('Ferramentas', 'Sete simuladores e três treinos. Tudo roda no seu navegador, com dados simulados.')}
  <div class="page wrap"><h2 class="sr">Todas as ferramentas</h2><div class="tools">${TOOLS.map(o => `<article class="tool" data-tool="${o.id}"><div class="tv" aria-hidden="true">${view(o)}</div>
    <div class="tool-t"><h3><a href="${o.href}">${o.name}</a></h3><p>${o.q}</p><p class="tool-f"><span>Capítulo: <a class="lk" href="#/ch/${o.ch}">${X.esc(X.shortTitle(X.CH[o.ch]))}</a></span>${mine[o.id] ? `<span>${mine[o.id]}</span>` : ''}</p></div></article>`).join('')}</div></div>`;
}
// Roda cada simulador com os valores iniciais e desenha o primeiro gráfico no cartão, quando ele entra na tela
export function mountTools(root) {
  const run = card => {
    const o = TOOLS.find(x => x.id === card.dataset.tool); if (!o || !o.lab) return;
    const c = card.querySelector('[data-c]'); c._h = 168;
    o.lab.run(Object.fromEntries(o.lab.ctl.map(k => [k.k, k.val])), { a: c, b: { _skip: 1 }, say() {}, html() {}, table() {}, kpis: xs => (card.querySelector('[data-k]').innerHTML = xs.slice(0, 2).map(([a, b]) => `<span>${a} <b>${b}</b></span>`).join('')) });
  };
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); run(e.target); } }), { rootMargin: '300px' });
  root.querySelectorAll('[data-tool]').forEach(c => io.observe(c));
  return () => io.disconnect();
}
