import test from 'node:test';
import assert from 'node:assert/strict';
import * as q from '../assets/quant.js';
const near = (a, b, tol, m) => assert.ok(Math.abs(a - b) <= tol, `${m || ''} ${a} vs ${b}`);

test('normal: cdf e inversa', () => { near(q.cdf(1.96), 0.9750021, 1e-6); near(q.cdf(-1), 0.1586553, 1e-6); near(q.inv(0.975), 1.959964, 1e-5); });
test('Black-Scholes: valor de referência do Hull (S=42, K=40, r=10%, σ=20%, 6 meses)', () => {
  const o = { S: 42, K: 40, T: 0.5, r: 0.1, sigma: 0.2 };
  near(q.bs(o).price, 4.76, 0.005); near(q.bs({ ...o, type: 'put' }).price, 0.81, 0.005);
});
test('Black-Scholes: paridade put-call e gregas por diferença finita', () => {
  const o = { S: 100, K: 105, T: 0.75, r: 0.12, sigma: 0.3 }, c = q.bs(o), p = q.bs({ ...o, type: 'put' });
  near(c.price - p.price, 100 - 105 * Math.exp(-0.09), 1e-9);
  for (const type of ['call', 'put']) {
    const f = x => q.bs({ ...o, type, ...x }).price, g = q.bs({ ...o, type }), h = 1e-3;
    near((f({ S: 100 + h }) - f({ S: 100 - h })) / (2 * h), g.delta, 1e-5, 'delta');
    near((f({ S: 100.1 }) - 2 * f({}) + f({ S: 99.9 })) / 0.01, g.gamma, 1e-5, 'gamma');
    near((f({ sigma: 0.3 + h }) - f({ sigma: 0.3 - h })) / (2 * h) / 100, g.vega, 1e-5, 'vega');
    near(-(f({ T: 0.75 + h }) - f({ T: 0.75 - h })) / (2 * h) / 365, g.theta, 1e-5, 'theta');
    near((f({ r: 0.12 + h }) - f({ r: 0.12 - h })) / (2 * h) / 100, g.rho, 1e-5, 'rho');
  }
});
test('MBG: média e probabilidade batem com a fórmula', () => {
  const o = { mu: 0.1, sigma: 0.25, T: 1, steps: 12, n: 40000, seed: 1 }, end = q.gbm(o).map(p => p[12]);
  near(q.mean(end), 100 * Math.exp(0.1), 0.5); near(end.filter(x => x < 100).length / o.n, q.probBelow(o), 0.01);
});
test('VaR e ES em uma amostra conhecida', () => { const r = q.varEs(Array.from({ length: 100 }, (_, i) => i - 50), 0.95); assert.equal(r.var, 46); assert.equal(r.es, 48); });
test('backtest: sem antecipação, preço futuro não muda o passado', () => {
  const p = q.regimePrices({ days: 600, seed: 2 }), a = q.backtest(p), p2 = [...p]; for (let i = 400; i < 600; i++) p2[i] *= 1.5;
  const b = q.backtest(p2); for (let i = 0; i < 400; i++) assert.equal(a.eq[i], b.eq[i]);
});
test('backtest: espiar o preço de hoje infla o Sharpe em média', () => {
  let d = 0; for (let s = 1; s <= 60; s++) { const p = q.regimePrices({ seed: s }); d += q.backtest(p, { peek: true, fast: 5, slow: 20 }).sharpe - q.backtest(p, { fast: 5, slow: 20 }).sharpe; }
  assert.ok(d / 60 > 0.2, String(d / 60));
});
test('backtest: o stop zera a posição e limita a perda seguinte', () => {
  for (let s = 1; s < 40; s++) { const r = q.backtest(q.regimePrices({ seed: s }), { stop: 0.1 }); if (r.killed > 0) { assert.ok(r.pos.slice(r.killed + 1).every(x => x === 0)); assert.ok(r.maxdd > -0.2); return; } } assert.fail('nenhum stop disparou');
});
test('ruído: o melhor de N cresce como a fórmula prevê', () => {
  // A fórmula é aproximada (para N=10 dá 1,575; o valor exato é 1,539), e o erro padrão com estas repetições fica perto de 0,015
  for (const [n, R] of [[10, 1500], [200, 400]]) { let m = 0; for (let s = 0; s < R; s++) m += Math.max(...q.noiseSharpes({ n, seed: s + 1 })) / R; near(m, q.expMaxSharpe(n), 0.08, `N=${n}`); }
});
test('Kelly: máximo do crescimento', () => { near(q.kelly(0.55, 1), 0.1, 1e-12); const f = q.kelly(0.4, 2.5); assert.ok(q.growth(f, 0.4, 2.5) > q.growth(f + 0.02, 0.4, 2.5) && q.growth(f, 0.4, 2.5) > q.growth(f - 0.02, 0.4, 2.5)); });
test('fronteira: pesos somam 1, retorno confere e a mínima variância é mínima', () => {
  const mu = [0.12, 0.15, 0.10], C = q.covMatrix([0.2, 0.3, 0.08], [[1, .5, .1], [.5, 1, 0], [.1, 0, 1]]), mv = q.portVol(q.minVar(C), C);
  for (const x of q.frontier(mu, C)) { near(x.w.reduce((a, b) => a + b), 1, 1e-9); near(q.dot(x.w, mu), x.ret, 1e-9); assert.ok(x.vol >= mv - 1e-12); }
});
test('título: cupom igual à taxa vale o par; duração e convexidade por diferença finita', () => {
  near(q.bond({ y: 0.10 }).price, 1000, 1e-8);
  const h = 1e-4, b = q.bond({ y: 0.12 }), u = q.bond({ y: 0.12 + h }).price, d = q.bond({ y: 0.12 - h }).price;
  near(-(u - d) / (2 * h) / b.price, b.modified, 1e-5); near((u - 2 * b.price + d) / (h * h) / b.price, b.convexity, 1e-3);
  near(q.bond({ coupon: 0, years: 3, y: 0.13 }).macaulay, 3, 1e-12);
});
