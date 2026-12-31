// Laboratório: simuladores que rodam no navegador. Todos os dados são simulados.
import * as Q from './quant.js';
import { xy, nf, pf, hist } from './charts.js';

const R = (k, label, min, max, step, val, f = v => nf(v, 0)) => ({ t: 'range', k, label, min, max, step, val, f });
const T = (k, label, val = false) => ({ t: 'check', k, label, val });
const O = (k, label, opts, val) => ({ t: 'sel', k, label, opts, val });
const seedBtn = label => ({ t: 'seed', k: 'seed', label, val: 11 });
const pct0 = v => pf(v / 100, 0), pct1 = v => pf(v / 100, 1);

export const LABS = [
{ id: 'backtest', name: 'Backtest honesto', q: 'Uma regra de médias móveis ganha de comprar e esperar?', chs: ['O3', 'F3', 'C5'],
  about: 'A série de preços é simulada, com fases de alta, queda e lado. A regra compra quando a média rápida está acima da lenta e fica fora do mercado no resto do tempo. Cada troca custa 0,05%.',
  tries: ['Ligue "espiar o preço de hoje" e veja o Sharpe subir sem nenhuma habilidade nova.', 'Ache os melhores parâmetros nesta série e depois sorteie outra. Eles continuam bons?', 'Ponha um limite de queda de 10% e veja o que ele salva e o que ele custa.'],
  ctl: [R('fast', 'Média rápida', 2, 60, 1, 20, v => `${v} dias`), R('slow', 'Média lenta', 20, 200, 5, 100, v => `${v} dias`), R('stop', 'Parar se a queda passar de', 0, 40, 5, 0, v => (v ? `${v}%` : 'sem limite')), T('peek', 'Espiar o preço de hoje (erro de antecipação)'), seedBtn('Sortear outra série')],
  run(v, ui) {
    const p = Q.regimePrices({ seed: v.seed }), slow = Math.max(v.slow, v.fast + 1), a = Q.backtest(p, { fast: v.fast, slow, stop: v.stop / 100, peek: v.peek }), b = Q.perf(p.map(x => x / p[0]), p.slice(1).map((x, i) => x / p[i] - 1)), h = p.map(x => x / p[0]);
    const every = 5, take = f => p.map((_, i) => i).filter(i => i % every === 0 || i === p.length - 1).map(i => [i / 252, f(i)]);
    const dd = s => { let m = 0; return s.map(x => (m = Math.max(m, x), x / m - 1)); }, da = dd(a.eq), db = dd(h);
    ui.kpis([['Retorno ao ano', pf(a.cagr), `comprar e esperar: ${pf(b.cagr)}`], ['Sharpe', nf(a.sharpe), `comprar e esperar: ${nf(b.sharpe)}`], ['Queda máxima', pf(a.maxdd), `comprar e esperar: ${pf(b.maxdd)}`], ['Trocas', nf(a.trades, 0), `em ${nf(p.length / 252, 0)} anos`]]);
    xy(ui.a, { aria: 'Patrimônio da regra e de comprar e esperar, por ano', yTitle: 'Patrimônio simulado (começa em 1)', xTitle: 'Anos', fx: x => nf(x, 0), tx: x => `Ano ${nf(x, 1)}`, fy: x => nf(x, 1), ty: x => nf(x, 2), lines: [{ name: 'Regra das médias', c: 'c1', pts: take(i => a.eq[i]) }, { name: 'Comprar e esperar', c: 'c2', pts: take(i => h[i]) }] });
    xy(ui.b, { h: 190, aria: 'Queda em relação ao topo', yTitle: 'Queda desde o topo', fx: x => nf(x, 0), tx: x => `Ano ${nf(x, 1)}`, fy: x => pf(x, 0), ty: x => pf(x, 1), hrefs: v.stop ? [{ v: -v.stop / 100, label: `limite de ${v.stop}%` }] : [], lines: [{ name: 'Regra das médias', c: 'c1', pts: take(i => da[i]) }, { name: 'Comprar e esperar', c: 'c2', pts: take(i => db[i]) }] });
    if (v.peek) { const c = Q.backtest(p, { fast: v.fast, slow, stop: v.stop / 100 }); ui.say(`Com o erro ligado o Sharpe aparece como ${nf(a.sharpe)}. Sem ele, é ${nf(c.sharpe)}. A diferença é informação que você não teria na hora.`, 'warn'); }
    else ui.say(a.killed > 0 ? `O limite de queda disparou no ano ${nf(a.killed / 252, 1)} e a regra ficou fora do mercado até o fim.` : a.sharpe > b.sharpe ? 'Nesta série a regra foi melhor por unidade de risco. Sorteie outras antes de acreditar.' : 'Nesta série a regra perdeu de comprar e esperar por unidade de risco.');
    ui.table(['Medida', 'Regra', 'Comprar e esperar'], [['Retorno total', pf(a.total), pf(b.total)], ['Retorno ao ano', pf(a.cagr), pf(b.cagr)], ['Volatilidade', pf(a.vol), pf(b.vol)], ['Sharpe', nf(a.sharpe), nf(b.sharpe)], ['Queda máxima', pf(a.maxdd), pf(b.maxdd)]]);
  } },
{ id: 'opcoes', name: 'Opções e gregas', q: 'O que acontece com o preço de uma opção quando tudo se mexe?', chs: ['O1', 'F4', 'M8'],
  about: 'Preço por Black-Scholes, sem dividendos e com volatilidade constante. Vega e rho são por 1 ponto percentual; teta é por dia corrido.',
  tries: ['Reduza o prazo até 1 dia e acompanhe o gama perto do strike.', 'Compare a vega com 30 e com 365 dias.', 'Troque para put e confira os sinais de delta e teta.'],
  ctl: [O('type', 'Tipo', [['call', 'Call (compra)'], ['put', 'Put (venda)']], 'call'), R('S', 'Preço da ação', 60, 140, 1, 100, v => `R$ ${v}`), R('K', 'Strike', 60, 140, 1, 100, v => `R$ ${v}`), R('vol', 'Volatilidade', 5, 80, 1, 30, pct0), R('days', 'Dias até o vencimento', 1, 365, 1, 60), R('r', 'Juro contínuo ao ano', 0, 20, 0.5, 10, pct1), O('g', 'Curva de baixo', [['delta', 'Delta'], ['gamma', 'Gama'], ['vega', 'Vega'], ['theta', 'Teta']], 'delta')],
  run(v, ui) {
    const o = { K: v.K, T: v.days / 365, r: v.r / 100, sigma: v.vol / 100, type: v.type }, now = Q.bs({ ...o, S: v.S }), xs = Array.from({ length: 121 }, (_, i) => 50 + i * 100 / 120), names = { delta: 'Delta', gamma: 'Gama', vega: 'Vega', theta: 'Teta' };
    ui.kpis([['Preço', `R$ ${nf(now.price)}`, `valor se vencesse agora: R$ ${nf(Math.max(0, v.type === 'call' ? v.S - v.K : v.K - v.S))}`], ['Delta', nf(now.delta, 3), 'ações para neutralizar uma opção'], ['Gama', nf(now.gamma, 4), 'quanto o delta muda por R$ 1'], ['Vega', nf(now.vega, 3), 'por 1 ponto de volatilidade'], ['Teta', nf(now.theta, 3), 'por dia que passa']]);
    xy(ui.a, { aria: 'Valor da opção hoje e no vencimento para cada preço da ação', yTitle: 'Valor da opção (R$)', xTitle: 'Preço da ação (R$)', tx: x => `Ação a R$ ${nf(x, 1)}`, ty: y => `R$ ${nf(y)}`, x: [50, 150], vrefs: [{ v: v.S, label: `ação R$ ${v.S}` }], lines: [{ name: 'Hoje', c: 'c1', pts: xs.map(S => [S, Q.bs({ ...o, S }).price]) }, { name: 'No vencimento', c: 'c2', dash: 1, pts: xs.map(S => [S, Math.max(0, v.type === 'call' ? S - v.K : v.K - S)]) }] });
    const d = { delta: 2, gamma: 3, vega: 2, theta: 2 }[v.g];
    xy(ui.b, { h: 200, aria: `${names[v.g]} para cada preço da ação`, yTitle: names[v.g], tx: x => `Ação a R$ ${nf(x, 1)}`, fy: y => nf(y, d), ty: y => nf(y, d + 1), x: [50, 150], vrefs: [{ v: v.S, label: `ação R$ ${v.S}` }], lines: [{ name: names[v.g], c: 'c1', pts: xs.map(S => [S, Q.bs({ ...o, S })[v.g]]) }] });
    const mv = v.S * v.vol / 100 / Math.sqrt(252); ui.say(`Com volatilidade de ${v.vol}%, o mercado embute um movimento típico de R$ ${nf(mv)} por dia útil. Quem compra a opção e protege o delta ganha nos dias em que a ação anda mais do que isso.`);
    ui.table(['Medida', 'Valor'], [['Preço', nf(now.price, 4)], ['Delta', nf(now.delta, 4)], ['Gama', nf(now.gamma, 4)], ['Vega', nf(now.vega, 4)], ['Teta', nf(now.theta, 4)], ['Rho', nf(now.rho, 4)]]);
  } },
{ id: 'montecarlo', name: 'Monte Carlo e VaR', q: 'Qual é a chance de perder dinheiro, e quanto no pior caso?', chs: ['M8', 'M9', 'M4'],
  about: 'Mil trajetórias de um movimento browniano geométrico, com R$ 100 no início. O VaR de 95% é a perda que só 5% dos cenários superam; o ES é a perda média nesses 5%.',
  tries: ['Dobre a volatilidade sem mexer no retorno e veja a mediana cair.', 'Aumente o prazo: a chance de perda cai, mas a perda no pior caso sobe?', 'Sorteie de novo e veja o quanto o VaR simulado oscila.'],
  ctl: [R('mu', 'Retorno esperado ao ano', -10, 30, 1, 12, pct0), R('vol', 'Volatilidade ao ano', 5, 80, 1, 25, pct0), R('T', 'Prazo', 1, 10, 1, 1, v => (v > 1 ? `${v} anos` : '1 ano')), seedBtn('Sortear de novo')],
  run(v, ui) {
    const steps = 60, o = { mu: v.mu / 100, sigma: v.vol / 100, T: v.T }, ps = Q.gbm({ ...o, steps, n: 1000, seed: v.seed }), end = ps.map(p => p[steps]), s = [...end].sort((a, b) => a - b), r = Q.varEs(end.map(x => x - 100)), at = q => Array.from({ length: steps + 1 }, (_, t) => { const c = ps.map(p => p[t]).sort((a, b) => a - b); return [t / steps * v.T, Q.quantile(c, q)]; });
    const lo = end.filter(x => x < 100).length / 1000, hi = Q.quantile(s, 0.985);
    ui.kpis([['Chance de perda', pf(lo), `pela fórmula exata: ${pf(Q.probBelow(o))}`], ['VaR 95%', r.var > 0 ? `R$ ${nf(r.var, 1)}` : 'sem perda', 'em cada R$ 100'], ['ES 95%', r.es > 0 ? `R$ ${nf(r.es, 1)}` : 'sem perda', 'perda média nos piores 5%'], ['Mediana final', `R$ ${nf(Q.quantile(s, .5), 1)}`, `média: R$ ${nf(Q.mean(end), 1)}`]]);
    const med = at(.5), p95 = at(.95), p5 = at(.05);
    xy(ui.a, { aria: 'Trajetórias simuladas com percentis 5, 50 e 95', yTitle: 'Patrimônio simulado (R$)', xTitle: 'Anos', fx: x => nf(x, v.T > 3 ? 0 : 1), tx: x => `Ano ${nf(x, 1)}`, ty: y => `R$ ${nf(y, 1)}`, y: [Math.max(0, s[5] - 8), Math.max(hi, 115)], x: [0, v.T], many: ps.slice(0, 110).map(p => [...p].map((y, t) => [t / steps * v.T, y])), lines: [{ name: 'Mediana', c: 'c1', pts: med }, { name: 'Melhores 5%', c: 'c2', pts: p95 }, { name: 'Piores 5%', c: 'c3', pts: p5 }] });
    const bars = hist(end, 28, s[0], hi).map(b => ({ ...b, c: b.x1 <= 100 ? 'c3' : 'c1' }));
    xy(ui.b, { h: 200, aria: 'Distribuição do valor final', yTitle: 'Cenários', xTitle: 'Valor final (R$); em vermelho, abaixo do início', bars: { name: 'cenários', items: bars, tip: b => `R$ ${nf(b.x0, 0)} a R$ ${nf(b.x1, 0)}` }, vrefs: [{ v: 100, label: 'início' }, { v: Q.quantile(s, .05), label: '5% piores' }] });
    ui.say(`A média sobe com o retorno esperado, mas a mediana cresce só ${pf(o.mu - o.sigma ** 2 / 2)} ao ano: a volatilidade cobra metade do seu quadrado.`);
    ui.table(['Percentil', 'Valor final (R$)'], [1, 5, 25, 50, 75, 95, 99].map(q => [`${q}%`, nf(Q.quantile(s, q / 100), 1)]));
  } },
{ id: 'kelly', name: 'Tamanho de aposta', q: 'Quanto apostar quando você tem vantagem?', chs: ['O4', 'M4', 'F3'],
  about: 'Uma aposta repetida 200 vezes. Você ganha b vezes o que apostou com probabilidade p e perde a aposta no resto. O capital inicial é 1.',
  tries: ['Aposte o dobro de Kelly e veja o crescimento ir a zero com vantagem a favor.', 'Compare meio Kelly com Kelly cheio: quanto crescimento você perde e quanto risco evita?', 'Baixe a chance de ganho até Kelly dar zero.'],
  ctl: [R('p', 'Chance de ganhar', 30, 80, 1, 55, pct0), R('b', 'Quanto paga', 0.5, 3, 0.1, 1, v => `${nf(v, 1)} para 1`), R('f', 'Fração apostada', 1, 60, 1, 10, pct0), seedBtn('Sortear de novo')],
  run(v, ui) {
    const p = v.p / 100, f = v.f / 100, k = Q.kelly(p, v.b), g = Q.growth(f, p, v.b), ps = Q.betPaths({ p, b: v.b, f, n: 300, seed: v.seed }), end = ps.map(x => x[200]).sort((a, b) => a - b), half = ps.filter(x => Math.min(...x) <= .5).length / 300, xs = Array.from({ length: 81 }, (_, i) => i / 100).filter(x => x < .8), lg = x => Math.max(-4, Math.log10(x));
    ui.kpis([['Fração de Kelly', pf(k), k ? 'a que mais faz crescer' : 'sem vantagem, não aposte'], ['Crescimento por rodada', pf(g, 2), `no melhor caso: ${pf(Q.growth(k, p, v.b), 2)}`], ['Capital mediano no fim', `${nf(Q.quantile(end, .5), 2)}×`, 'depois de 200 apostas'], ['Caíram à metade', pf(half, 0), 'dos 300 jogadores, em algum momento']]);
    xy(ui.a, { aria: 'Crescimento por rodada para cada fração apostada', yTitle: 'Crescimento por rodada', xTitle: 'Fração apostada', fx: x => pf(x, 0), tx: x => `Apostando ${pf(x, 0)}`, fy: y => pf(y, 1), ty: y => pf(y, 2), y: [Math.min(-.03, Math.max(-.25, g * 1.3)), Math.max(.01, Q.growth(k, p, v.b) * 1.35)], hrefs: [{ v: 0, label: 'não cresce' }], vrefs: [{ v: k, label: `Kelly ${pf(k, 0)}` }, ...(Math.abs(k - f) > .004 ? [{ v: f, label: `você ${pf(f, 0)}` }] : [])], lines: [{ name: 'Crescimento', c: 'c1', pts: xs.map(x => [x, Q.growth(x, p, v.b)]) }] });
    const q = z => Array.from({ length: 41 }, (_, i) => [i * 5, lg(Q.quantile(ps.map(x => x[i * 5]).sort((a, b) => a - b), z))]);
    xy(ui.b, { h: 230, aria: 'Capital de 300 jogadores em escala logarítmica', yTitle: 'Capital (escala logarítmica)', xTitle: 'Apostas', tx: x => `Depois de ${nf(x, 0)} apostas`, fy: y => { const w = 10 ** y; return nf(w, w < .1 ? 2 : w < 1 ? 1 : 0) + '×'; }, ty: y => nf(10 ** y, 2) + '×', many: ps.slice(0, 60).map(x => x.filter((_, i) => i % 4 === 0).map((y, i) => [i * 4, lg(y)])), lines: [{ name: 'Mediana', c: 'c1', pts: q(.5) }, { name: 'Piores 10%', c: 'c3', pts: q(.1) }] });
    ui.say(!k ? 'Sem vantagem, qualquer aposta repetida encolhe o capital.' : f > 2 * k ? 'Você tem vantagem e mesmo assim o capital mediano encolhe: a aposta é maior que o dobro de Kelly.' : f > k ? 'Acima de Kelly você cresce menos e sofre mais. Não há motivo para ficar aqui.' : `Você usa ${pf(f / k, 0)} de Kelly e captura ${pf(g / Q.growth(k, p, v.b), 0)} do crescimento máximo.`, k && f > 2 * k ? 'warn' : '');
    ui.table(['Fração', 'Crescimento por rodada'], [.25, .5, 1, 1.5, 2].map(m => [`${nf(m, 2)} × Kelly (${pf(m * k, 1)})`, m * k < 1 ? pf(Q.growth(m * k, p, v.b), 3) : 'quebra']));
  } },
{ id: 'ruido', name: 'O melhor do acaso', q: 'Quão bom parece o melhor de muitos testes sem valor nenhum?', chs: ['O3', 'C5', 'O5'],
  about: 'Cada estratégia aqui é puro acaso: retornos diários normais com média zero. O programa calcula o Sharpe de cada uma e mostra a melhor.',
  tries: ['Teste 500 estratégias em 1 ano. Você compraria a melhor?', 'Aumente para 10 anos de dados e veja o melhor resultado cair.', 'Sorteie de novo: a vencedora é sempre outra.'],
  ctl: [R('n', 'Estratégias testadas', 10, 500, 10, 100), R('y', 'Anos de dados', 1, 10, 1, 1, v => (v > 1 ? `${v} anos` : '1 ano')), seedBtn('Testar de novo')],
  run(v, ui) {
    const s = Q.noiseSharpes({ n: v.n, days: 252 * v.y, seed: v.seed }), best = Math.max(...s), e = Q.expMaxSharpe(v.n, 252 * v.y), m = Math.max(1.2, best * 1.1, e * 1.1, -Math.min(...s)), w = .25, k = Math.ceil(m / w);
    ui.kpis([['Melhor Sharpe', nf(best), 'de estratégias sem habilidade'], ['Esperado pelo acaso', nf(e), `melhor de ${v.n} em ${v.y} ${v.y > 1 ? 'anos' : 'ano'}`], ['Acima de 1', nf(s.filter(x => x > 1).length, 0), `de ${v.n} estratégias`], ['Estatística t da melhor', nf(best * Math.sqrt(v.y)), 'corte sugerido na literatura: 3']]);
    xy(ui.a, { aria: 'Distribuição dos Sharpes', yTitle: 'Estratégias', xTitle: 'Sharpe anual', fx: x => nf(x, 1), bars: { name: 'estratégias', c: 'c2', items: hist(s, 2 * k, -k * w, k * w).map(b => ({ ...b, c: best >= b.x0 && best <= b.x1 ? 'c1' : 'c2' })), tip: b => `Sharpe de ${nf(b.x0)} a ${nf(b.x1)}` }, vrefs: [{ v: best, label: `a melhor: ${nf(best)}` }] });
    const xs = Array.from({ length: 45 }, (_, i) => Math.log10(5) + i * (Math.log10(1000) - Math.log10(5)) / 44);
    xy(ui.b, { h: 200, aria: 'Melhor Sharpe esperado conforme o número de testes', yTitle: 'Melhor Sharpe esperado do acaso', xTitle: 'Estratégias testadas (escala logarítmica)', xt: [1, 2, 3], fx: x => nf(10 ** x, 0), tx: x => `${nf(10 ** x, 0)} testes`, fy: y => nf(y, 1), ty: y => nf(y), y: [0, Q.expMaxSharpe(1000, 252 * v.y) * 1.12], lines: [{ name: 'Esperado', c: 'c1', pts: xs.map(x => [x, Q.expMaxSharpe(10 ** x, 252 * v.y)]) }], dots: [{ x: Math.log10(v.n), y: e, name: `${v.n} testes`, c: 'c1' }] });
    ui.say(`Um Sharpe de ${nf(best)} nesta simulação não vale nada. Antes de comemorar um resultado seu, conte quantas versões você testou.`);
    ui.table(['Testes', `Melhor Sharpe esperado em ${v.y} ${v.y > 1 ? 'anos' : 'ano'}`], [10, 50, 100, 500, 1000].map(n => [nf(n, 0), nf(Q.expMaxSharpe(n, 252 * v.y))]));
  } },
{ id: 'carteira', name: 'Fronteira eficiente', q: 'Quanto risco a diversificação tira sem custar retorno?', chs: ['F3', 'M3', 'M5'],
  about: 'Três ativos com números ilustrativos: ações, títulos (retorno de 11%, volatilidade de 6%) e ouro (retorno de 9%, volatilidade de 16%). O ouro não tem correlação com os títulos e tem 0,1 com as ações. Vender a descoberto é permitido.',
  tries: ['Leve a correlação entre ações e títulos para −0,5 e veja a fronteira recuar para a esquerda.', 'Suba o retorno das ações em 1 ponto e observe o quanto os pesos mudam.', 'Aproxime o juro do retorno dos títulos: a carteira tangente fica instável.'],
  ctl: [R('mu', 'Retorno das ações', 8, 25, 0.5, 16, pct1), R('vol', 'Volatilidade das ações', 10, 45, 1, 24, pct0), R('c', 'Correlação ações e títulos', -80, 80, 5, 20, v => nf(v / 100, 2)), R('rf', 'Juro sem risco', 2, 10, 0.5, 8, pct1)],
  run(v, ui) {
    const mu = [v.mu / 100, .11, .09], vol = [v.vol / 100, .06, .16], c = v.c / 100, C = Q.covMatrix(vol, [[1, c, .1], [c, 1, 0], [.1, 0, 1]]), rf = v.rf / 100, nm = ['Ações', 'Títulos', 'Ouro'], mv = Q.minVar(C), tg = Q.tangency(mu, C, rf), st = w => [Q.dot(w, mu), Q.portVol(w, C)], [rm, vm] = st(mv), [rt, vt] = st(tg), ok = vt < .6 && rt > rm, fr = Q.frontier(mu, C, 81, rm - .03, Math.max(...mu) + .02), up = fr.filter(p => p.ret >= rm), row = (r, s) => [['c1', 'retorno', pf(r)], ['c1', 'volatilidade', pf(s)]];
    ui.kpis([['Menor risco possível', pf(vm), `retorno de ${pf(rm)}`], ['Melhor Sharpe', ok ? nf((rt - rf) / vt) : 'indefinido', ok ? `retorno ${pf(rt)}, risco ${pf(vt)}` : 'juro alto demais para estes ativos'], ['Sharpe só com ações', nf((mu[0] - rf) / vol[0]), 'sem diversificar']]);
    const dots = [...nm.map((name, i) => ({ x: vol[i], y: mu[i], name, c: 'c2', at: [[10, 18], [9, 17], [9, -8]][i] })), { x: vm, y: rm, name: 'Menor risco', c: 'c1', at: [-9, 12] }, ...(ok ? [{ x: vt, y: rt, name: 'Melhor Sharpe', c: 'c1', at: [-7, -9] }] : [])];
    xy(ui.a, { aria: 'Fronteira eficiente em risco e retorno', yTitle: 'Retorno ao ano', xTitle: 'Volatilidade ao ano', fx: x => pf(x, 0), fy: y => pf(y, 0), x: [0, Math.max(.3, vol[0] * 1.15)], y: [.04, Math.max(...mu) + .025], lines: [{ name: 'Fronteira eficiente', c: 'c1', pts: up.map(p => [p.vol, p.ret]) }, { name: 'Parte ineficiente', c: 'c2', dash: 1, pts: fr.filter(p => p.ret <= rm).map(p => [p.vol, p.ret]) }], dots, points: [...dots.map(d => ({ ...d, rows: row(d.y, d.x) })), ...up.map(p => ({ x: p.vol, y: p.ret, name: 'Carteira na fronteira', rows: [...row(p.ret, p.vol), ...p.w.map((w, i) => ['c2', nm[i], pf(w, 0)])] }))] });
    ui.html(ui.b, `<table class="t"><thead><tr><th>Carteira</th>${nm.map(n => `<th class="num">${n}</th>`).join('')}</tr></thead><tbody>${[['Menor risco', mv], ...(ok ? [['Melhor Sharpe', tg]] : [])].map(([n, w]) => `<tr><td>${n}</td>${w.map(x => `<td class="num">${pf(x, 0)}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
    ui.say('Os pesos dependem de retornos esperados que ninguém conhece bem. Mexa um pouco nas entradas e veja como a carteira "ótima" muda; é por isso que gestores usam limites e estimativas encolhidas.');
    ui.table(null);
  } },
{ id: 'titulo', name: 'Título e duração', q: 'Quanto um título prefixado perde quando o juro sobe?', chs: ['O2', 'F1', 'M1'],
  about: 'Título de R$ 1.000 com cupom semestral, taxa composta ao ano. A reta usa só a duração; a curva tracejada soma a convexidade.',
  tries: ['Zere o cupom: a duração vira o próprio prazo.', 'Compare a perda de um título de 2 anos com a de um de 20 para a mesma alta do juro.', 'Aplique um choque de 5 pontos e veja o quanto a reta erra.'],
  ctl: [R('c', 'Cupom ao ano', 0, 15, 1, 10, pct0), R('n', 'Prazo', 1, 30, 1, 10, v => (v > 1 ? `${v} anos` : '1 ano')), R('y', 'Taxa de mercado', 3, 20, 0.5, 13, pct1), R('d', 'Choque na taxa', -5, 5, 0.25, 1, v => `${v > 0 ? '+' : ''}${nf(v, 2)} p.p.`)],
  run(v, ui) {
    const o = { coupon: v.c / 100, years: v.n }, y = v.y / 100, d = v.d / 100, b = Q.bond({ ...o, y }), n = Q.bond({ ...o, y: Math.max(.001, y + d) }).price, l1 = x => b.price * (1 - b.modified * (x - y)), l2 = x => l1(x) + b.price * .5 * b.convexity * (x - y) ** 2, xs = Array.from({ length: 81 }, (_, i) => .005 + i * .245 / 80);
    ui.kpis([['Preço', `R$ ${nf(b.price)}`, 'para R$ 1.000 no vencimento'], ['Duração', `${nf(b.macaulay)} anos`, `modificada: ${nf(b.modified)}`], ['Convexidade', nf(b.convexity, 1), 'quanto a curva se afasta da reta'], ['Com o choque', pf(n / b.price - 1, 2), `pela duração: ${pf(-b.modified * d, 2)}`]]);
    xy(ui.a, { aria: 'Preço do título para cada taxa, com as aproximações', yTitle: 'Preço (R$)', xTitle: 'Taxa de mercado', fx: x => pf(x, 0), tx: x => `Taxa de ${pf(x)}`, ty: p => `R$ ${nf(p)}`, y: [0, Q.bond({ ...o, y: .03 }).price * 1.02], x: [.005, .25], vrefs: [{ v: y, label: `hoje ${pf(y)}` }], lines: [{ name: 'Preço exato', c: 'c1', pts: xs.map(x => [x, Q.bond({ ...o, y: x }).price]) }, { name: 'Só duração', c: 'c2', pts: xs.map(x => [x, l1(x)]) }, { name: 'Duração e convexidade', c: 'c3', dash: 1, pts: xs.map(x => [x, l2(x)]) }] });
    ui.html(ui.b, '');
    ui.say(`Uma mudança de ${nf(v.d, 2)} ponto${Math.abs(v.d) >= 2 ? 's' : ''} leva o preço de R$ ${nf(b.price)} para R$ ${nf(n)}. A duração sozinha erra por R$ ${nf(Math.abs(n - l1(y + d)))}; com convexidade, o erro é de R$ ${nf(Math.abs(n - l2(y + d)))}.`);
    ui.table(['Choque', 'Exato', 'Só duração', 'Com convexidade'], [-.02, -.01, .01, .02, .03].filter(s => y + s > 0).map(s => [`${s > 0 ? '+' : ''}${nf(s * 100, 0)} p.p.`, pf(Q.bond({ ...o, y: y + s }).price / b.price - 1, 2), pf(l1(y + s) / b.price - 1, 2), pf(l2(y + s) / b.price - 1, 2)]));
  } },
];
export const labOf = id => LABS.find(l => l.id === id);

const spark = { // miniaturas desenhadas com a mesma matemática dos simuladores
  backtest: () => { const p = Q.regimePrices({ seed: 11 }); return [Q.backtest(p).eq, p.map(x => x / p[0])]; }, opcoes: () => [Array.from({ length: 40 }, (_, i) => Q.bs({ S: 70 + i * 1.5, K: 100, T: .3, r: .1, sigma: .3 }).price), Array.from({ length: 40 }, (_, i) => Math.max(0, 70 + i * 1.5 - 100))],
  montecarlo: () => Q.gbm({ n: 7, steps: 40, seed: 4, sigma: .3 }), kelly: () => [Array.from({ length: 40 }, (_, i) => Q.growth(i * .006, .55, 1))], ruido: () => [Array.from({ length: 40 }, (_, i) => Q.expMaxSharpe(3 + i * 12))],
  carteira: () => null, titulo: () => [Array.from({ length: 40 }, (_, i) => Q.bond({ years: 10, y: .03 + i * .005 }).price)],
};
export function sparkSVG(id) {
  const W = 240, H = 84; let ps = spark[id]();
  const P = (pts, c) => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return [xs, ys, c, pts]; };
  let sets = ps ? ps.map((s, k) => P([...s].map((y, i) => [i, y]), k ? 'c2' : 'c1')) : [P(Q.frontier([.16, .11, .09], Q.covMatrix([.24, .06, .16], [[1, .2, .1], [.2, 1, 0], [.1, 0, 1]]), 40, .085, .18).map(p => [p.vol, p.ret]), 'c1')];
  const x0 = Math.min(...sets.map(s => Math.min(...s[0]))), x1 = Math.max(...sets.map(s => Math.max(...s[0]))), y0 = Math.min(...sets.map(s => Math.min(...s[1]))), y1 = Math.max(...sets.map(s => Math.max(...s[1])));
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${sets.reverse().map(s => { const st = Math.max(1, Math.floor(s[3].length / 90)); return `<path class="l ${s[2]}" vector-effect="non-scaling-stroke" d="${s[3].filter((_, i) => i % st === 0).map((p, i) => `${i ? 'L' : 'M'}${(4 + (p[0] - x0) / (x1 - x0) * (W - 8)).toFixed(1)} ${(H - 6 - (p[1] - y0) / (y1 - y0) * (H - 12)).toFixed(1)}`).join('')}"/>`; }).join('')}</svg>`;
}
export function pageLab(id, X) {
  if (!id) return `${X.crumbs(X.A('#/hoje', 'Hoje'), 'Laboratório')}<h1>Laboratório</h1>
    <p class="muted lead">Mexa nos números e veja o que muda. Tudo roda no seu navegador, com dados simulados.</p>
    <div class="labs">${LABS.map(l => `<a class="lab-card" href="#/lab/${l.id}">${sparkSVG(l.id)}<strong>${l.name}</strong><span>${l.q}</span></a>`).join('')}</div>`;
  const l = labOf(id); if (!l) return X.notFound();
  const ctl = c => c.t === 'range' ? `<label class="ctl"><span>${c.label}<output data-out="${c.k}"></output></span><input type="range" data-k="${c.k}" min="${c.min}" max="${c.max}" step="${c.step}" value="${c.val}"></label>`
    : c.t === 'check' ? `<label class="ctl chk"><input type="checkbox" data-k="${c.k}"> <span>${c.label}</span></label>`
    : c.t === 'sel' ? `<label class="ctl"><span>${c.label}</span><select data-k="${c.k}">${c.opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`
    : `<button type="button" class="ctl-btn" data-seed>${c.label}</button>`;
  const k = LABS.indexOf(l), nx = LABS[(k + 1) % LABS.length];
  return `${X.crumbs(X.A('#/hoje', 'Hoje'), X.A('#/lab', 'Laboratório'), l.name)}<h1>${l.name}</h1><p class="muted lead">${l.q}</p>
    <div class="lab-page" data-lab="${id}"><form class="lab-ctl" aria-label="Controles">${l.ctl.map(ctl).join('')}<button type="button" class="ghost small" data-restore>Voltar aos valores iniciais</button></form>
    <div class="lab-out"><div class="lab-k" data-kpis></div><p class="lab-say" data-say role="status"></p><div class="plotbox" data-a></div><div class="plotbox" data-b></div>
      <details class="lab-t" data-tw><summary>Ver os números</summary><div data-t></div></details></div></div>
    <div class="lab-notes"><section><h2>Experimente</h2><ul>${l.tries.map(t => `<li>${t}</li>`).join('')}</ul></section><section><h2>Como funciona</h2><p>${l.about}</p><p>Para entender por trás: ${l.chs.map(c => `<a href="#/ch/${c}">${X.esc(X.CH[c].title)}</a>`).join(', ')}.</p></section></div>
    <a class="callout next" href="#/lab/${nx.id}"><span><small>Próximo simulador</small><b>${nx.name}</b></span><span class="go">Abrir</span></a>`;
}
export function mountLab(root) {
  const box = root.querySelector('[data-lab]'); if (!box) return;
  const l = labOf(box.dataset.lab), $ = s => box.querySelector(s), v = Object.fromEntries(l.ctl.map(c => [c.k, c.val])); let raf = 0;
  const ui = {
    a: $('[data-a]'), b: $('[data-b]'),
    kpis: xs => ($('[data-kpis]').innerHTML = xs.map(([a, b, c]) => `<div><span>${a}</span><b>${b}</b><small>${c || ''}</small></div>`).join('')),
    say: (t, c = '') => { const e = $('[data-say]'); e.textContent = t; e.className = 'lab-say ' + c; },
    html: (e, h) => { e.innerHTML = h; e.classList.toggle('empty-box', !h); },
    table: (h, rows) => { $('[data-tw]').hidden = !h; if (h) $('[data-t]').innerHTML = `<table class="t"><thead><tr>${h.map((x, i) => `<th class="${i ? 'num' : ''}">${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((x, i) => `<td class="${i ? 'num' : ''}">${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`; },
  };
  const sync = () => l.ctl.forEach(c => { const i = $(`[data-k="${c.k}"]`); if (!i) return; if (c.t === 'check') i.checked = v[c.k]; else i.value = v[c.k]; if (c.t === 'range') { $(`[data-out="${c.k}"]`).textContent = c.f(v[c.k]); i.setAttribute('aria-valuetext', c.f(v[c.k])); i.style.setProperty('--v', (v[c.k] - c.min) / (c.max - c.min) * 100 + '%'); } });
  const go = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => l.run(v, ui)); };
  box.addEventListener('input', e => { const i = e.target; if (!i.dataset.k) return; const c = l.ctl.find(x => x.k === i.dataset.k); v[c.k] = c.t === 'check' ? i.checked : c.t === 'range' ? +i.value : i.value; sync(); go(); });
  box.addEventListener('submit', e => e.preventDefault());
  box.addEventListener('click', e => { if (e.target.closest('[data-seed]')) { v.seed = 1 + Math.floor(Math.random() * 1e6); go(); } if (e.target.closest('[data-restore]')) { l.ctl.forEach(c => (v[c.k] = c.val)); sync(); go(); } });
  sync(); l.run(v, ui);
  return () => cancelAnimationFrame(raf);
}
